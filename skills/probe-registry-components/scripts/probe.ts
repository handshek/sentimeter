#!/usr/bin/env bun
// Installs components from shadcn registries into a scratch Vite lab outside
// the repo, renders them in small host frames, and measures how they fit.

import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const LAB =
  process.env.SENTIMETER_LAB ?? join(homedir(), ".cache", "sentimeter-lab");
const PROBES =
  process.env.SENTIMETER_PROBES ??
  join(homedir(), ".cache", "sentimeter-probes");
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// Tailwind skips node_modules when scanning for classes, so build output kept
// there never feeds back into the next build's CSS.
const DIST = join(LAB, "node_modules", ".probe-dist");
const HARNESS_FILES = [
  "probe.html",
  "vite.probe.config.ts",
  "src/probe/harness.tsx",
  "src/probe/entry.tsx",
  "src/probe/probe.css",
];

// ---------- small utilities ----------

function die(message: string): never {
  console.error(`probe: ${message}`);
  process.exit(1);
}

function parse(argv: string[]) {
  const flags: Record<string, string> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (!token.startsWith("--")) positional.push(token);
    else if (argv[i + 1] === undefined || argv[i + 1]!.startsWith("--"))
      flags[token.slice(2)] = "true";
    else flags[token.slice(2)] = argv[++i]!;
  }
  return { flags, positional };
}

// stdin is closed on purpose: a CLI that wants to ask a question fails here
// instead of hanging, and the person runs that step themselves.
function run(command: string, argv: string[], cwd: string) {
  console.log(`$ ${command} ${argv.join(" ")}`);
  const result = spawnSync(command, argv, {
    cwd,
    stdio: ["ignore", "inherit", "inherit"],
  });
  return result.status === 0;
}

function portIsFree(port: number) {
  return (
    spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], {
      encoding: "utf8",
    }).stdout.trim() === ""
  );
}

function labGit(...argv: string[]) {
  return spawnSync(
    "git",
    [
      "-C",
      LAB,
      "-c",
      "user.name=lab",
      "-c",
      "user.email=lab@localhost",
      ...argv,
    ],
    { encoding: "utf8" },
  ).stdout;
}

// ---------- lab ----------

function setup() {
  if (!existsSync(join(LAB, "components.json"))) {
    mkdirSync(dirname(LAB), { recursive: true });
    const ok = run(
      "bunx",
      [
        "shadcn@latest",
        "init",
        "--template",
        "vite",
        "--defaults",
        "--no-monorepo",
        "--name",
        basename(LAB),
        "--cwd",
        dirname(LAB),
      ],
      dirname(LAB),
    );
    if (!ok || !existsSync(join(LAB, "components.json")))
      die(
        `shadcn init failed. If it asked a question, run it yourself:\n  cd ${dirname(LAB)} && bunx shadcn@latest init --template vite --defaults --no-monorepo --name ${basename(LAB)}`,
      );
  }
  if (!existsSync(join(LAB, "src/components/ui/popover.tsx")))
    addItems(["popover"]);
  writeHarness();
  console.log(`lab ready: ${LAB}`);
}

function addItems(items: string[]) {
  if (items.length === 0) die("usage: probe.ts add <item or url>…");
  const ok = run("bunx", ["shadcn@latest", "add", ...items, "--yes"], LAB);
  const changes = labGit("status", "--short").trim();
  if (changes) {
    console.log(`\nfiles and dependencies that arrived:\n${changes}`);
    // One lab commit per add, so `git -C <lab> show --stat` later answers
    // what each item brought.
    labGit("add", "-A");
    labGit("commit", "-q", "-m", `add ${items.join(" ")}`);
  }
  if (!ok)
    die(
      `shadcn add failed. If it asked a question (overwrite, registry login), run it yourself:\n  cd ${LAB} && bunx shadcn@latest add ${items.join(" ")}`,
    );
}

function writeHarness() {
  const exclude = join(LAB, ".git/info/exclude");
  if (existsSync(exclude)) {
    const current = readFileSync(exclude, "utf8");
    const missing = HARNESS_FILES.filter((f) => !current.includes(`/${f}\n`));
    if (missing.length)
      writeFileSync(exclude, current + missing.map((f) => `/${f}\n`).join(""));
  }
  mkdirSync(join(LAB, "src/probe"), { recursive: true });
  // Tailwind skips git-ignored files, and the probe files are git-excluded so
  // they never show up as lab changes; an explicit @source glob scans them anyway.
  writeFileSync(
    join(LAB, "src/probe/probe.css"),
    `@import "../index.css";\n@source "./*.tsx";\n`,
  );
  writeFileSync(
    join(LAB, "probe.html"),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>probe</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/probe/harness.tsx"></script>
  </body>
</html>
`,
  );
  writeFileSync(
    join(LAB, "vite.probe.config.ts"),
    `import { defineConfig, mergeConfig } from "vite"
import base from "./vite.config.ts"

export default mergeConfig(
  base,
  defineConfig({
    logLevel: "warn",
    build: {
      outDir: ${JSON.stringify(DIST)},
      emptyOutDir: true,
      rollupOptions: { input: "probe.html" },
    },
  })
)
`,
  );
  writeFileSync(
    join(LAB, "src/probe/harness.tsx"),
    `// Renders the probe entry inside one host frame chosen by ?frame=&width=.
import { Component, useEffect, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import "./probe.css"
import Probe from "./entry"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const params = new URLSearchParams(location.search)
const frame = params.get("frame") ?? "column"
const width = Number(params.get("width") ?? 288)

class Catch extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    return this.state.error ? (
      <p data-probe-error className="text-destructive">
        {String(this.state.error.message)}
      </p>
    ) : (
      this.props.children
    )
  }
}

const probe = (
  <div data-probe-root className="contents">
    <Catch>
      <Probe />
    </Catch>
  </div>
)

function Host() {
  if (frame === "popover")
    return (
      <Popover open>
        <PopoverTrigger render={<Button variant="outline" />}>
          Open
        </PopoverTrigger>
        <PopoverContent data-probe-container align="start">
          {probe}
        </PopoverContent>
      </Popover>
    )
  if (frame === "sidebar")
    return (
      <aside
        className="min-h-40 w-64 bg-sidebar text-sidebar-foreground"
        style={{ boxShadow: "inset -1px 0 0 var(--sidebar-border)" }}
      >
        <div data-probe-container className="p-2">
          {probe}
        </div>
      </aside>
    )
  return (
    <div
      data-probe-container
      className="outline-1 outline-muted-foreground/40 outline-dashed"
      style={{ width }}
    >
      {probe}
    </div>
  )
}

function Ready({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.body.dataset.probeReady = "1"
  }, [])
  return children
}

createRoot(document.getElementById("root")!).render(
  <Ready>
    <main data-probe-frame className="inline-block p-6">
      <p className="mb-3 font-mono text-xs text-muted-foreground">
        {frame === "column" ? \`column \${width}px\` : frame}
      </p>
      <Host />
    </main>
  </Ready>
)
`,
  );
}

// ---------- entry ----------

function writeEntry(target: string | undefined, snippet: string | undefined) {
  const entry = join(LAB, "src/probe/entry.tsx");
  if (snippet) {
    const path = resolve(snippet);
    if (!existsSync(path)) die(`no snippet at ${path}`);
    writeFileSync(entry, readFileSync(path, "utf8"));
    return basename(path, extname(path));
  }
  if (!target)
    die("usage: probe.ts probe <lab file>[#Export] | --snippet <file.tsx>");
  const [file, exportName] = target.split("#") as [string, string | undefined];
  const path = resolve(LAB, file);
  if (!existsSync(path)) die(`no file at ${path}`);
  const source = readFileSync(path, "utf8");
  if (!exportName && !/export\s+default\b/.test(source)) {
    const named = [
      ...source.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g),
    ].map((m) => m[1]);
    die(
      `${file} has no default export. Name one (${target}#${named[0] ?? "Name"}) or pass --snippet; exports: ${named.join(", ") || "none found"}`,
    );
  }
  const spec = `./${relative(join(LAB, "src/probe"), path).replace(/\.tsx?$/, "")}`;
  writeFileSync(
    entry,
    exportName
      ? `import { ${exportName} as Target } from "${spec}"\nexport default function Probe() {\n  return <Target />\n}\n`
      : `import Target from "${spec}"\nexport default function Probe() {\n  return <Target />\n}\n`,
  );
  return `${basename(dirname(path)) === "ui" ? "" : `${basename(dirname(path))}-`}${basename(path, extname(path))}${exportName ? `-${exportName}` : ""}`;
}

// ---------- CDP ----------

class Cdp {
  private ws!: WebSocket;
  private id = 0;
  private pending = new Map<number, (msg: any) => void>();
  listeners: ((method: string, params: any) => void)[] = [];

  async connect(url: string) {
    this.ws = new WebSocket(url);
    await new Promise<void>((ok, fail) => {
      this.ws.onopen = () => ok();
      this.ws.onerror = () => fail(new Error(`cannot connect to ${url}`));
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id === undefined)
        for (const l of this.listeners) l(msg.method, msg.params);
      else this.pending.get(msg.id)?.(msg);
    };
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<any> {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((ok, fail) => {
      const timer = setTimeout(
        () => fail(new Error(`${method} got no reply`)),
        30_000,
      );
      this.pending.set(id, (msg) => {
        clearTimeout(timer);
        this.pending.delete(id);
        if (msg.error) fail(new Error(`${method}: ${msg.error.message}`));
        else ok(msg.result);
      });
    });
  }

  async evaluate(expression: string) {
    const { result, exceptionDetails } = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails)
      throw new Error(exceptionDetails.exception?.description ?? "evaluate");
    return result.value;
  }
}

// ---------- measurement (runs in the page) ----------

type Measure = {
  error?: string;
  container: number;
  component: number;
  componentRightGap: number;
  containerOverflow: number;
  overflow: {
    el: string;
    scrollWidth: number;
    clientWidth: number;
    mode: string;
  }[];
  wrapped: { el: string; lines: number; text: string }[];
  narrow: { el: string; width: number; height: number; kind: string }[];
  smallestTarget?: string;
  clip: { x: number; y: number; width: number; height: number };
};

// Serialized into the page with toString, so it must stay self-contained.
function measure() {
  const container = document.querySelector("[data-probe-container]")!;
  const root = document.querySelector("[data-probe-root]")!;
  const frame = document.querySelector("[data-probe-frame]")!;
  const error = document.querySelector("[data-probe-error]")?.textContent;
  const round = (n: number) => Math.round(n * 10) / 10;
  const describe = (el: Element) => {
    const slot = el.hasAttribute("data-probe-container")
      ? "container"
      : (el.getAttribute("data-slot") ?? el.getAttribute("role"));
    const label =
      el.getAttribute("aria-label") ??
      ((el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 24) ||
        el.getAttribute("title") ||
        (el.matches("button, a, [role]") ? "(unnamed)" : ""));
    return `${el.tagName.toLowerCase()}${slot ? `[${slot}]` : ""}${label ? ` "${label}"` : ""}`;
  };

  const style = getComputedStyle(container);
  const box = container.getBoundingClientRect();
  const contentLeft =
    box.left +
    parseFloat(style.borderLeftWidth) +
    parseFloat(style.paddingLeft);
  const contentWidth =
    container.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight);
  const rects = [...root.children]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width || r.height);
  const left = Math.min(...rects.map((r) => r.left));
  const right = Math.max(...rects.map((r) => r.right));
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));

  const all = [container, ...container.querySelectorAll("*")];
  const overflowing = all.filter(
    (el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1,
  );
  // Ancestors of an overflowing element report the same excess; keep the
  // innermost ones, which hold the content that does not fit.
  const overflow = overflowing
    .filter((el) => !overflowing.some((o) => o !== el && el.contains(o)))
    .map((el) => {
      const x = getComputedStyle(el).overflowX;
      return {
        el: describe(el),
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        mode:
          x === "auto" || x === "scroll"
            ? "scrolls"
            : x === "visible"
              ? "spills"
              : "clipped",
      };
    });

  const wrapped: Measure["wrapped"] = [];
  const range = document.createRange();
  for (const el of all) {
    const texts = [...el.childNodes].filter(
      (n) => n.nodeType === 3 && n.textContent!.trim(),
    );
    if (!texts.length) continue;
    const bottoms: number[] = [];
    for (const text of texts) {
      range.selectNodeContents(text);
      for (const r of range.getClientRects())
        if (r.width > 0) bottoms.push(r.bottom);
    }
    bottoms.sort((a, b) => a - b);
    const lines = bottoms.filter(
      (b, i) => i === 0 || b - bottoms[i - 1]! > 4,
    ).length;
    if (lines > 1)
      wrapped.push({
        el: describe(el),
        lines,
        text: texts
          .map((t) => t.textContent!.trim())
          .join(" ")
          .slice(0, 40),
      });
  }

  const targets = container.querySelectorAll(
    'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], [role="tab"], [role="slider"], [role="option"], [role="menuitem"]',
  );
  const narrow: Measure["narrow"] = [];
  let smallest: { area: number; text: string } | undefined;
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    // Visually hidden inputs (sr-only) are 1px boxes, not targets.
    if (r.width <= 1 || r.height <= 1) continue;
    const text = `${round(r.width)}×${round(r.height)} ${describe(el)}`;
    if (!smallest || r.width * r.height < smallest.area)
      smallest = { area: r.width * r.height, text };
    if (r.width < 24)
      narrow.push({
        el: describe(el),
        width: round(r.width),
        height: round(r.height),
        kind: "target",
      });
  }
  for (const el of all) {
    const r = el.getBoundingClientRect();
    const own = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent!.trim())
      .join("");
    if (own.length >= 3 && r.width > 1 && r.width < 24)
      narrow.push({
        el: describe(el),
        width: round(r.width),
        height: round(r.height),
        kind: "text",
      });
  }

  const shot = [frame.getBoundingClientRect(), box];
  if (rects.length)
    shot.push(new DOMRect(left, top, right - left, bottom - top));
  const x = Math.max(0, Math.min(...shot.map((r) => r.left)) - 12);
  const y = Math.max(0, Math.min(...shot.map((r) => r.top)) - 12);
  return {
    error,
    container: round(contentWidth),
    component: rects.length ? round(right - left) : 0,
    componentRightGap: rects.length
      ? round(contentLeft + contentWidth - right)
      : 0,
    containerOverflow: container.scrollWidth - container.clientWidth,
    overflow,
    wrapped,
    narrow,
    smallestTarget: smallest?.text,
    clip: {
      x,
      y,
      width: Math.max(...shot.map((r) => r.right)) + 12 - x,
      height: Math.max(...shot.map((r) => r.bottom)) + 12 - y,
    },
  } satisfies Measure;
}

// ---------- probe ----------

async function probe(flags: Record<string, string>, positional: string[]) {
  if (!existsSync(join(LAB, "components.json"))) setup();
  writeHarness();
  const name = writeEntry(positional[0], flags.snippet);
  const widths = (flags.widths ?? "240,288,320,390,640")
    .split(",")
    .map(Number)
    .filter((w) => w > 0);
  const port = Number(flags.port ?? 3121);
  const chromePort = Number(flags["chrome-port"] ?? 9334);
  const viewport = Number(flags.viewport ?? 1280);
  if (port === 3000) die("port 3000 belongs to the dev server; pick another");
  for (const p of [port, chromePort])
    if (!portIsFree(p)) die(`port ${p} is taken; pass --port/--chrome-port`);
  if (!existsSync(CHROME))
    die(`Chrome not found at ${CHROME}; set CHROME_PATH`);

  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);
  const out = resolve(flags.out ?? join(PROBES, `${name}-${stamp}`));
  mkdirSync(out, { recursive: true });

  if (
    !run(
      join(LAB, "node_modules/.bin/vite"),
      ["build", "--config", "vite.probe.config.ts"],
      LAB,
    )
  )
    die("vite build failed (see above); the entry is src/probe/entry.tsx");

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(request) {
      const path = new URL(request.url).pathname;
      const file = Bun.file(join(DIST, path === "/" ? "probe.html" : path));
      return file.size ? new Response(file) : new Response("", { status: 404 });
    },
  });
  const profile = mkdtempSync(join(tmpdir(), "probe-chrome-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      `--remote-debugging-port=${chromePort}`,
      "--remote-debugging-address=127.0.0.1",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-component-update",
      "--hide-scrollbars",
      "about:blank",
    ],
    { detached: true, stdio: "ignore" },
  );
  // Kill only the process group this run started, never Chrome by name.
  const stop = () => {
    try {
      process.kill(-chrome.pid!, "SIGKILL");
    } catch {}
    server.stop(true);
    rmSync(profile, { recursive: true, force: true });
  };
  process.on("SIGINT", () => (stop(), process.exit(130)));

  try {
    const base = `http://127.0.0.1:${chromePort}`;
    for (let i = 0; ; i++) {
      if (
        await fetch(`${base}/json/version`).then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      if (i > 120) throw new Error("Chrome did not start");
      await Bun.sleep(250);
    }
    const target = await (
      await fetch(`${base}/json/new?about:blank`, { method: "PUT" })
    ).json();
    const cdp = new Cdp();
    await cdp.connect(target.webSocketDebuggerUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: viewport,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });
    let pageErrors: string[] = [];
    cdp.listeners.push((method, params) => {
      if (method === "Runtime.exceptionThrown")
        pageErrors.push(params.exceptionDetails.exception?.description ?? "");
      if (method === "Runtime.consoleAPICalled" && params.type === "error")
        pageErrors.push(
          params.args.map((a: any) => a.value ?? a.description).join(" "),
        );
    });

    const frames = [
      ...widths.map((w) => ({
        id: `column-${w}`,
        query: `frame=column&width=${w}`,
      })),
      { id: "popover-w72", query: "frame=popover" },
      { id: "sidebar-16rem", query: "frame=sidebar" },
    ];
    const results: (Measure & {
      frame: string;
      png: string;
      pageErrors: string[];
    })[] = [];
    for (const frame of frames) {
      pageErrors = [];
      await cdp.send("Page.navigate", {
        url: `http://127.0.0.1:${port}/?${frame.query}`,
      });
      for (
        let i = 0;
        !(await cdp
          .evaluate("document.body?.dataset.probeReady === '1'")
          .catch(() => false));
        i++
      ) {
        if (i > 100)
          throw new Error(
            `${frame.id} never rendered: ${pageErrors.join("; ")}`,
          );
        await Bun.sleep(100);
      }
      // Entrance animations would otherwise be measured mid-flight.
      await cdp.evaluate(
        "document.fonts.ready.then(() => { document.getAnimations().forEach((a) => a.finish()); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))) })",
      );
      const m = (await cdp.evaluate(`(${measure.toString()})()`)) as Measure;
      const png = join(out, `${frame.id}.png`);
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { ...m.clip, scale: 1 },
      });
      writeFileSync(png, Buffer.from(data, "base64"));
      results.push({ ...m, frame: frame.id, png, pageErrors });
    }
    const text = report(name, results, out);
    writeFileSync(join(out, "report.txt"), text);
    writeFileSync(join(out, "report.json"), JSON.stringify(results, null, 2));
    console.log(text);
  } finally {
    stop();
  }
}

function report(
  name: string,
  results: (Measure & { frame: string; pageErrors: string[] })[],
  out: string,
) {
  const pad = (s: string | number, n: number) => String(s).padEnd(n);
  const lines = [
    `probe ${name} → ${out}`,
    "widths in CSS px; container is its content box; out is how far the component passes it",
    "",
    `${pad("frame", 15)}${pad("container", 11)}${pad("component", 16)}${pad("overflow", 10)}${pad("wrapped", 9)}${pad("narrow<24", 11)}smallest target`,
  ];
  for (const r of results) {
    const out =
      r.componentRightGap < -0.5 ? ` +${-r.componentRightGap} out` : "";
    const modes = [...new Set(r.overflow.map((o) => o.mode))].join(",");
    lines.push(
      `${pad(r.frame, 15)}${pad(r.container, 11)}${pad(`${r.component}${out}`, 16)}${pad(modes || "none", 10)}${pad(r.wrapped.length, 9)}${pad(r.narrow.length, 11)}${r.smallestTarget?.split(" ")[0] ?? "-"}`,
    );
  }
  for (const r of results) {
    const details = [
      ...(r.error ? [`  render error: ${r.error}`] : []),
      ...r.pageErrors.map((e) => `  page error: ${e.split("\n")[0]}`),
      ...r.overflow.map(
        (o) =>
          `  overflow ${o.mode}: ${o.el} ${o.scrollWidth} > ${o.clientWidth}`,
      ),
      ...r.wrapped.map((w) => `  wraps ${w.lines} lines: ${w.el}`),
      ...r.narrow.map(
        (n) => `  narrow ${n.kind} ${n.width}×${n.height}: ${n.el}`,
      ),
      ...(r.smallestTarget ? [`  smallest target ${r.smallestTarget}`] : []),
    ];
    if (details.length) lines.push("", `${r.frame}:`, ...details);
  }
  return `${lines.join("\n")}\n`;
}

// ---------- main ----------

const [command = "help", ...rest] = process.argv.slice(2);
const { flags, positional } = parse(rest);
switch (command) {
  case "setup":
    setup();
    break;
  case "add":
    if (!existsSync(join(LAB, "components.json"))) setup();
    addItems(rest);
    break;
  case "probe":
    await probe(flags, positional).catch((e: Error) => die(e.message));
    break;
  default:
    console.log(
      readFileSync(join(SCRIPT_DIR, "../SKILL.md"), "utf8").split("## ")[0],
    );
    console.log(
      "commands: setup | add <item|url|@registry/name>… [shadcn add flags] | probe <lab file>[#Export] | probe --snippet <file.tsx> [--widths 240,288,320,390,640] [--out dir] [--port 3121] [--chrome-port 9334] [--viewport 1280]",
    );
}
