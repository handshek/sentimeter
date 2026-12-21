#!/usr/bin/env bun
// Launch check: one pass/fail report on whether the built site is good to go.
// Reuses sv.ts to build, serve and drive the browser. Run from the repo root.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { REGISTRY_URL, SITE_URL } from "../../../apps/registry/site.config.ts";

const SV = join(dirname(fileURLToPath(import.meta.url)), "sv.ts");
const REPO = join(dirname(SV), "../../..");
const HOME =
  process.env.SENTIMETER_VERIFY_HOME ??
  join(homedir(), ".cache", "sentimeter-verify");
const flags = new Set(process.argv.slice(2));
const passThrough = process.argv.slice(2).filter((a) => a !== "--live");

type Result = { check: string; status: "PASS" | "FAIL" | "WARN"; note: string };
const results: Result[] = [];
function record(status: Result["status"], check: string, note: string) {
  results.push({ check, status, note });
  console.log(`${status.padEnd(4)} ${check}: ${note}`);
}
const sv = (...a: string[]) =>
  spawnSync(SV, a, { cwd: REPO, encoding: "utf8", maxBuffer: 1 << 26 });

// ---------- run ownership ----------

const current = join(HOME, "current.json");
const reused = existsSync(current);
if (reused) {
  // A run left up may serve a build older than the working tree.
  const doctor = sv("doctor");
  if (doctor.status !== 0) {
    console.error(doctor.stdout + doctor.stderr);
    process.exit(1);
  }
} else {
  const launch = sv("launch", ...passThrough);
  if (launch.status !== 0) {
    console.error(launch.stdout + launch.stderr);
    process.exit(1);
  }
  // Also runs when a check throws, so a failed run never leaves the site up.
  process.on("exit", () => void sv("stop"));
}
const state = JSON.parse(readFileSync(current, "utf8"));
const ORIGIN = `http://127.0.0.1:${state.sitePort}`;

// ---------- helpers ----------

const get = (url: string, init: RequestInit = {}) =>
  fetch(url, { signal: AbortSignal.timeout(15_000), ...init });
// Absolute URLs on the production origin are checked against this build.
const local = (url: string) =>
  url.startsWith(SITE_URL) ? ORIGIN + url.slice(SITE_URL.length) : url;
const pathOf = (url: string) => new URL(url).pathname.replace(/(.)\/$/, "$1");
const HOSTED = ["/dashboard", "/sign-in", "/sign-up", "/widgets"];
const NOT_PUBLIC = [...HOSTED, "/spec", "/widget-frame", "/block-frame"];
const meta = (html: string, attr: string, name: string) =>
  html
    .match(
      new RegExp(
        `<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"|<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`,
        "i",
      ),
    )
    ?.slice(1)
    .find((v) => v !== undefined);
const decode = (v?: string) =>
  v
    ?.replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"');

// ---------- 3. robots and sitemap ----------

const robotsRes = await get(`${ORIGIN}/robots.txt`);
const robots = robotsRes.ok ? await robotsRes.text() : "";
const sitemapRes = await get(`${ORIGIN}/sitemap.xml`);
const sitemapXml = sitemapRes.ok ? await sitemapRes.text() : "";
const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => m[1]!,
);
const sitemapPaths = new Set(sitemapUrls.map(pathOf));

record(
  robotsRes.ok && sitemapRes.ok && sitemapUrls.length > 0 ? "PASS" : "FAIL",
  "robots.txt and sitemap.xml exist",
  `robots ${robotsRes.status}, sitemap ${sitemapRes.status} with ${sitemapUrls.length} URLs`,
);
const disallowed = [...robots.matchAll(/^Disallow:\s*(\S+)/gim)].map(
  (m) => m[1]!,
);
const robotsSitemap = robots.match(/^Sitemap:\s*(\S+)/im)?.[1];
const clash = [...sitemapPaths].filter((p) =>
  disallowed.some((d) => p === d || p.startsWith(d + "/")),
);
record(
  robotsSitemap === `${SITE_URL}/sitemap.xml` && clash.length === 0
    ? "PASS"
    : "FAIL",
  "robots.txt agrees with sitemap.xml",
  `Sitemap line ${robotsSitemap ?? "missing"}; disallows ${disallowed.join(" ") || "nothing"}; sitemap URLs blocked by robots: ${clash.join(", ") || "none"}`,
);
const leaked = NOT_PUBLIC.filter((p) =>
  [...sitemapPaths].some((s) => s === p || s.startsWith(p + "/")),
);
record(
  leaked.length === 0 ? "PASS" : "FAIL",
  "hosted, dev and frame routes are not in the sitemap",
  leaked.length
    ? `listed: ${leaked.join(", ")}`
    : `checked ${NOT_PUBLIC.join(" ")}`,
);
for (const path of HOSTED) {
  let res = await get(ORIGIN + path, { redirect: "manual" });
  const hops = [`${res.status}`];
  for (let i = 0; i < 5 && res.status >= 300 && res.status < 400; i++) {
    const to = new URL(res.headers.get("location") ?? "/", ORIGIN + path);
    hops.push(to.pathname);
    res = await get(to.href, { redirect: "manual" });
    hops.push(`${res.status}`);
  }
  const body = res.status === 200 ? await res.text() : "";
  // Closed hosted routes render a "Hosted analytics" placeholder (hosted-config.ts).
  const closed = /<title>Hosted analytics/.test(body);
  const ui = /clerk/i.test(body);
  record(
    !ui && (res.status === 404 || hops.length > 1 || closed) ? "PASS" : "FAIL",
    `${path} stays closed`,
    `${hops.join(" → ")}${ui ? "; hosted UI rendered" : ""}`,
  );
}
const spec = await get(`${ORIGIN}/spec`);
record(
  spec.status === 404 ? "PASS" : "FAIL",
  "/spec is 404 in the production build",
  `status ${spec.status}`,
);

// ---------- 1. crawl ----------

type Page = { path: string; html: string; status: number; type: string };
const pages = new Map<string, Page>();
const externals = new Set<string>();
const queue = ["/", ...sitemapPaths];
const bad: string[] = [];
const skip = /^\/(_next|favicon|icon|apple-icon)|\.\w{2,5}$/;
while (queue.length) {
  const batch = queue.splice(0, 8).filter((p) => !pages.has(p));
  await Promise.all(
    batch.map(async (path) => {
      if (pages.has(path)) return;
      pages.set(path, { path, html: "", status: 0, type: "" });
      const res = await get(ORIGIN + path).catch(() => null);
      const type = res?.headers.get("content-type") ?? "";
      const html = res && type.includes("html") ? await res.text() : "";
      pages.set(path, { path, html, status: res?.status ?? 0, type });
      if (!res || res.status >= 400)
        bad.push(`${path} ${res?.status ?? "no reply"}`);
      for (const [, href] of html.matchAll(
        /<a\b[^>]*\shref="([^"#]*)[^"]*"/g,
      )) {
        const url = new URL(decode(href)!, ORIGIN + path);
        const abs = local(url.href);
        if (/^https?:/.test(abs) && !abs.startsWith(ORIGIN)) {
          externals.add(url.href.split("#")[0]!);
        } else if (abs.startsWith(ORIGIN) && !skip.test(url.pathname)) {
          const p = pathOf(abs);
          if (!pages.has(p)) queue.push(p);
        }
      }
    }),
  );
}
record(
  bad.length === 0 ? "PASS" : "FAIL",
  "crawl: every internal link resolves",
  `${pages.size} routes visited from / and the sitemap${bad.length ? `; broken: ${bad.join(", ")}` : ""}`,
);
const sitemapBad: string[] = [];
for (const url of sitemapUrls) {
  const res = await get(local(url), { redirect: "manual" }).catch(() => null);
  if (res?.status !== 200)
    sitemapBad.push(`${pathOf(url)} ${res?.status ?? "no reply"}`);
}
record(
  sitemapBad.length === 0 ? "PASS" : "FAIL",
  "crawl: every sitemap URL returns 200",
  sitemapBad.length ? sitemapBad.join(", ") : `${sitemapUrls.length} URLs`,
);
// Pages the crawl reached that read like public docs but the sitemap omits.
const html = [...pages.values()].filter(
  (p) => p.type.includes("html") && p.status === 200,
);
const shouldList = html
  .map((p) => p.path)
  .filter(
    (p) =>
      !sitemapPaths.has(p) &&
      !NOT_PUBLIC.some((n) => p === n || p.startsWith(n + "/")),
  );
record(
  shouldList.length === 0 ? "PASS" : "FAIL",
  "crawl: no linked page is missing from the sitemap",
  shouldList.length
    ? `missing: ${shouldList.join(", ")}`
    : "all linked HTML routes are listed",
);
const dead: string[] = [];
await Promise.all(
  [...externals].map(async (url) => {
    let res = await get(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!res || res.status >= 400)
      res = await get(url, { signal: AbortSignal.timeout(8000) }).catch(
        () => null,
      );
    if (!res || res.status >= 400)
      dead.push(`${url} ${res?.status ?? "no reply"}`);
  }),
);
record(
  dead.length === 0 ? "PASS" : "WARN",
  "external links respond",
  dead.length ? dead.join(", ") : `${externals.size} links`,
);

// ---------- 2. SEO per page ----------

const seo: string[] = [];
const titles = new Map<string, string[]>();
const descriptions = new Map<string, string[]>();
const ogImages = new Set<string>();
for (const path of new Set(["/", ...sitemapPaths])) {
  const page = pages.get(path);
  if (!page || !page.html) continue;
  const h = page.html;
  const problems: string[] = [];
  const h1 = (h.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) problems.push(`${h1} h1`);
  const title = decode(h.match(/<title[^>]*>([^<]*)<\/title>/)?.[1])?.trim();
  if (!title) problems.push("no title");
  else titles.set(title, [...(titles.get(title) ?? []), path]);
  const desc = decode(meta(h, "name", "description"))?.trim();
  if (!desc) problems.push("no description");
  else descriptions.set(desc, [...(descriptions.get(desc) ?? []), path]);
  const canonical = decode(
    h.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1],
  );
  if (!canonical) problems.push("no canonical");
  else if (new URL(canonical).origin !== SITE_URL)
    problems.push(`canonical off-origin ${canonical}`);
  if (!/<html[^>]*\slang="[^"]+"/.test(h)) problems.push("no html lang");
  for (const [attr, name] of [
    ["property", "og:title"],
    ["property", "og:description"],
    ["property", "og:image"],
    ["name", "twitter:card"],
  ] as const)
    if (!meta(h, attr, name)) problems.push(`no ${name}`);
  const image = decode(meta(h, "property", "og:image"));
  if (image) ogImages.add(image);
  if (problems.length) seo.push(`${path}: ${problems.join(", ")}`);
}
for (const [what, map] of [
  ["title", titles],
  ["description", descriptions],
] as const)
  for (const [value, paths] of map)
    if (paths.length > 1)
      seo.push(
        `duplicate ${what} "${value.slice(0, 50)}" on ${paths.join(", ")}`,
      );
record(
  seo.length === 0 ? "PASS" : "FAIL",
  "SEO tags on every sitemap page",
  seo.length
    ? seo.join(" | ")
    : `${titles.size} pages with one h1, unique title and description, canonical, lang, og and twitter tags`,
);
// PNG header or JPEG start-of-frame gives the width without a library.
function imageWidth(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 0x89 && b[1] === 0x50) return v.getUint32(16);
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const m = b[i + 1]!;
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m))
        return v.getUint16(i + 7);
      i += 2 + v.getUint16(i + 2);
    }
  }
  return 0;
}
const imageNotes: string[] = [];
let imageOk = ogImages.size > 0;
for (const image of ogImages) {
  const res = await get(local(image)).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  const width = res?.ok
    ? imageWidth(new Uint8Array(await res.arrayBuffer()))
    : 0;
  const ok =
    image.startsWith(`${SITE_URL}/`) &&
    res?.status === 200 &&
    type.startsWith("image/") &&
    width === 1200;
  if (!ok) imageOk = false;
  imageNotes.push(
    `${image} → ${res?.status ?? "no reply"} ${type} ${width}px wide`,
  );
}
record(
  imageOk ? "PASS" : "FAIL",
  "og:image is on the site, 200, an image, 1200 wide",
  imageNotes.join("; ") || "no og:image found",
);

// ---------- 4. headers ----------

const home = await get(ORIGIN + "/");
const wanted = [
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Content-Security-Policy",
  "X-Frame-Options",
  "Permissions-Policy",
];
const have = wanted.filter((h) => home.headers.has(h));
const missing = wanted.filter((h) => !home.headers.has(h));
record(
  missing.length === 0 ? "PASS" : "WARN",
  "response headers on /",
  `present: ${have.join(", ") || "none"}; missing: ${missing.join(", ") || "none"}`,
);

// ---------- 5. machine-readable copies ----------

const llmsRes = await get(`${ORIGIN}/llms.txt`);
const llms = llmsRes.ok ? await llmsRes.text() : "";
record(
  llmsRes.status === 200 &&
    (llmsRes.headers.get("content-type") ?? "").startsWith("text/") &&
    llms.length > 0
    ? "PASS"
    : "FAIL",
  "/llms.txt is 200 text",
  `status ${llmsRes.status}, ${llmsRes.headers.get("content-type")}, ${llms.length} bytes`,
);
const llmsDead: string[] = [];
const llmsLinks = [
  ...new Set(
    [...llms.matchAll(/https?:\/\/[^\s)>\]"']+|\]\((\/[^)\s]*)\)/g)]
      .map((m) => (m[1] ? ORIGIN + m[1] : m[0].replace(/[.,]$/, "")))
      // "{name}" is a shadcn registry template, not a URL.
      .filter((link) => !link.includes("{")),
  ),
];
for (const link of llmsLinks) {
  const res = await get(local(link)).catch(() => null);
  if (!res || res.status >= 400)
    llmsDead.push(`${link} ${res?.status ?? "no reply"}`);
}
record(
  llmsDead.length === 0 && llmsLinks.length > 0 ? "PASS" : "FAIL",
  "every link in llms.txt resolves",
  llmsDead.length ? llmsDead.join(", ") : `${llmsLinks.length} links`,
);
const mdBad: string[] = [];
const docPaths = html
  .map((p) => p.path)
  .filter((p) => /^\/components\/[^/]+/.test(p) && p !== "/components");
for (const path of docPaths) {
  const res = await get(`${ORIGIN}${path}/markdown`).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (
    res?.status !== 200 ||
    !(type.startsWith("text/") || type.includes("markdown"))
  )
    mdBad.push(`${path}/markdown ${res?.status ?? "no reply"} ${type}`);
}
record(
  mdBad.length === 0 ? "PASS" : "FAIL",
  "each docs page has a /markdown copy",
  mdBad.length ? mdBad.join(", ") : `${docPaths.length} pages`,
);

// ---------- 6. install lock ----------

// The lock (apps/web/lib/install-access.ts) is closed unless INSTALL_COMMANDS=live.
const real =
  /shadcn(@\S+)?\s+add\s+[^"<\\]*sentimeter|@sentimeter\/|registry\.handshek\.workers\.dev/i;
const unlocked: string[] = [];
for (const p of pages.values()) {
  const hit = p.html.match(real);
  if (hit) unlocked.push(`${p.path} (${hit[0]})`);
}
record(
  unlocked.length === 0 ? "PASS" : "FAIL",
  "install lock: no real `shadcn add` command in any page",
  unlocked.length
    ? unlocked.join(", ")
    : `${pages.size} routes scanned with INSTALL_COMMANDS unset`,
);

// ---------- 7. console ----------

const consoleRun = sv("console", ...["/", ...sitemapPaths]);
if (consoleRun.status !== 0) {
  record(
    "FAIL",
    "console is clean on every page",
    `sv console failed: ${consoleRun.stderr.trim()}`,
  );
} else {
  const found = JSON.parse(
    consoleRun.stdout.trim().split("\n").pop()!,
  ) as Record<string, string[]>;
  // Vercel Analytics' script only exists on Vercel, so it 404s on any local build.
  const noisy = Object.entries(found)
    .map(([p, m]) => [p, m.filter((x) => !x.includes("/_vercel/"))] as const)
    .filter(([, m]) => m.length);
  record(
    noisy.length === 0 ? "PASS" : "FAIL",
    "console is clean on every page",
    noisy.length
      ? noisy.map(([p, m]) => `${p}: ${m.join(" / ")}`).join(" | ")
      : `${Object.keys(found).length} pages loaded without errors or hydration warnings`,
  );
}

// ---------- 8. live registry (optional) ----------

if (flags.has("--live")) {
  const build = spawnSync("bun", ["run", "registry:build"], {
    cwd: REPO,
    encoding: "utf8",
  });
  const items = JSON.parse(
    readFileSync(join(REPO, "apps/registry/registry.json"), "utf8"),
  ).items.map((i: { name: string }) => i.name);
  const drift: string[] = [];
  const files = (j: any) =>
    JSON.stringify(
      (j.files ?? [])
        .map((f: any) => [f.path, f.type, f.target, f.content])
        .sort(),
    );
  if (build.status !== 0) drift.push("local registry:build failed");
  else
    for (const name of items) {
      const res = await get(`${REGISTRY_URL}/r/${name}.json`).catch(() => null);
      const live = await res?.json().catch(() => null);
      const built = JSON.parse(
        readFileSync(join(REPO, `apps/registry/public/r/${name}.json`), "utf8"),
      );
      if (!live)
        drift.push(`${name}: live ${res?.status ?? "no reply"}, not JSON`);
      else if (files(live) !== files(built))
        drift.push(`${name}: live files differ from this build`);
    }
  record(
    drift.length === 0 ? "PASS" : "FAIL",
    "live registry matches this build",
    drift.length
      ? drift.join(", ")
      : `${items.length} items at ${REGISTRY_URL}`,
  );
}

// ---------- report ----------

const count = (s: Result["status"]) =>
  results.filter((r) => r.status === s).length;
const day = new Date().toISOString().slice(0, 10);
const dir = join(HOME, "launch-check", day);
mkdirSync(dir, { recursive: true });
const summary = `${count("PASS")} PASS, ${count("FAIL")} FAIL, ${count("WARN")} WARN`;
writeFileSync(
  join(dir, "REPORT.md"),
  `# Launch check ${new Date().toISOString()}\n\nBuild ${state.gitRev} (tree ${state.treeHash}) on ${ORIGIN}. **${summary}**\n\n| Status | Check | Evidence |\n| --- | --- | --- |\n${results.map((r) => `| ${r.status} | ${r.check} | ${r.note.replace(/\|/g, "\\|")} |`).join("\n")}\n`,
);
console.log(`\n${summary}. Report: ${join(dir, "REPORT.md")}`);
process.exit(count("FAIL") ? 1 : 0);
