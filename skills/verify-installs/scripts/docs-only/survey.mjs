// usage: node survey.mjs <label> <baseUrl> [slug...] — screenshot each /w/<slug> and dump its aria snapshot + console errors to evidence/
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "fs";
const [, , label, base, ...only] = process.argv;
const slugs = only.length
  ? only
  : JSON.parse(
      fs.readFileSync(`${VI.apps}/next-latest/components/demo/index.json`),
    ).map((x) => x.slug);
const ev = VI.evidence + "/";
fs.mkdirSync(ev + `screenshots/${label}`, { recursive: true });
fs.mkdirSync(ev + "aria", { recursive: true });
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = b.contexts()[0] ?? (await b.newContext());
for (const s of slugs) {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: 800, height: 600 });
  const errs = [];
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      errs.push(m.type() + ": " + m.text());
  });
  p.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  await p
    .goto(`${base}/w/${s}`, { waitUntil: "networkidle" })
    .catch((e) => errs.push("goto: " + e.message));
  await p.waitForTimeout(800);
  await p.screenshot({ path: ev + `screenshots/${label}/${s}-0-initial.png` });
  fs.writeFileSync(
    ev + `aria/${label}-${s}.txt`,
    (await p
      .locator("body")
      .ariaSnapshot()
      .catch((e) => String(e))) +
      "\n--- console ---\n" +
      errs.join("\n"),
  );
  await p.close();
}
await b.close();
