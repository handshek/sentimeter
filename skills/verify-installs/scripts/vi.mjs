#!/usr/bin/env node
// Control script for verify-installs: scratch run directories, a Chrome the run owns, background processes,
// a local registry, doctor and cleanup. Everything it starts is recorded in <run>/<kind>/state.json and
// stopped by PID group, never by name.
import { spawn, spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HOME, KINDS, LIVE_REGISTRY } from "./lib/env.mjs";

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const REPO = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: SCRIPTS,
  encoding: "utf8",
}).stdout.trim();
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PROTECTED_PORTS = [3000, 3300]; // the user's dev loop and docs server: never bind, probe, or kill

const die = (m) => {
  console.error(`vi: ${m}`);
  process.exit(1);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [cmd, ...rest] = process.argv.slice(2);

function parse(args) {
  const flags = {};
  const pos = [];
  let after = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--") {
      after = args.slice(i + 1);
      break;
    }
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) flags[k] = v;
      else if (args[i + 1] !== undefined && !args[i + 1].startsWith("--"))
        flags[k] = args[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { flags, pos, after };
}

const pointer = (kind) => path.join(HOME, `installs-current-${kind}`);
const stamp = () =>
  new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\..*/, "")
    .replace("T", "-");

function resolveRun(kind, flags, { create = false } = {}) {
  if (!KINDS[kind])
    die(`unknown kind "${kind}". One of: ${Object.keys(KINDS).join(", ")}`);
  // VI_RUN_ID only counts when it was exported for this kind, so sourcing two kinds in one shell cannot cross them.
  let runId =
    flags["run-id"] ??
    (process.env.VI_KIND === kind ? process.env.VI_RUN_ID : undefined);
  if (!runId && fs.existsSync(pointer(kind)))
    runId = fs.readFileSync(pointer(kind), "utf8").trim();
  if (!runId) {
    if (!create)
      die(`no run for ${kind}; start one with: vi.mjs launch ${kind}`);
    runId = `installs-${stamp()}`;
  }
  const dir = path.join(HOME, runId, kind);
  return { runId, dir, statePath: path.join(dir, "state.json") };
}

const readState = (statePath) =>
  fs.existsSync(statePath)
    ? JSON.parse(fs.readFileSync(statePath, "utf8"))
    : null;
const writeState = (statePath, s) =>
  fs.writeFileSync(statePath, JSON.stringify(s, null, 2));

function envLines(s) {
  const lines = {
    VI_RUN_ID: s.runId,
    VI_KIND: s.kind,
    VI_DIR: s.dir,
    VI_APPS: path.join(s.dir, "apps"),
    VI_EVID: path.join(s.dir, "evidence"),
    VI_LOGS: path.join(s.dir, "logs"),
    VI_PORT_BASE: s.portBase,
    VI_CDP: s.chromePort,
    VI_REGISTRY: s.registry,
    VI_HARNESS: path.join(HOME, "harness"),
    VI_SCRIPTS: SCRIPTS,
    VI_REPO: REPO,
  };
  return Object.entries(lines)
    .map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`)
    .join("\n");
}

// ---------- process helpers ----------
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const commandOf = (pid) => {
  try {
    return execFileSync("ps", ["-o", "command=", "-p", String(pid)], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "";
  }
};
const listeners = (port) => {
  const r = spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], {
    encoding: "utf8",
  });
  return r.stdout.split("\n").filter(Boolean).map(Number);
};
const pgidOf = (pid) => {
  try {
    return Number(
      execFileSync("ps", ["-o", "pgid=", "-p", String(pid)], {
        encoding: "utf8",
      }).trim(),
    );
  } catch {
    return 0;
  }
};
const portOwned = (port, rec) =>
  listeners(port).some((p) => p === rec.pid || pgidOf(p) === rec.pgid);

function startProc(s, { label, command, args, cwd, env = {}, port }) {
  if (port && PROTECTED_PORTS.includes(port))
    die(`port ${port} belongs to the user`);
  if (port && listeners(port).length)
    die(`port ${port} is already in use by pid ${listeners(port).join(",")}`);
  const log = path.join(s.dir, "logs", `${label}.log`);
  const fd = fs.openSync(log, "a");
  const child = spawn(command, args, {
    cwd,
    detached: true,
    stdio: ["ignore", fd, fd],
    env: { ...process.env, ...env },
  });
  child.unref();
  if (!child.pid) die(`could not start ${command}`);
  s.procs[label] = {
    pid: child.pid,
    pgid: child.pid,
    port: port ?? null,
    cmd: [command, ...args].join(" "),
    cwd,
    log,
  };
  return s.procs[label];
}

async function waitHttp(url, ms = 60000, ok = (r) => r.status < 500) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (ok(await fetch(url))) return true;
    } catch {}
    await sleep(500);
  }
  return false;
}

async function killRec(rec) {
  if (!rec || !alive(rec.pid)) return false;
  // pid reuse guard: only signal a group whose leader still looks like what we started
  const now = commandOf(rec.pid);
  const head = rec.cmd.split(" ")[0].split("/").pop();
  if (
    !now.includes(head) &&
    !now.includes(path.basename(rec.cmd.split(" ")[0]))
  ) {
    console.log(`  skip pid ${rec.pid}: now "${now.slice(0, 60)}"`);
    return false;
  }
  for (const sig of ["SIGTERM", "SIGKILL"]) {
    try {
      process.kill(-rec.pgid, sig);
    } catch {
      try {
        process.kill(rec.pid, sig);
      } catch {}
    }
    for (let i = 0; i < 20 && alive(rec.pid); i++) await sleep(150);
    if (!alive(rec.pid)) return true;
  }
  return !alive(rec.pid);
}

// ---------- commands ----------
function startChrome(s, flags) {
  const chromeArgs = [
    flags.headed ? null : "--headless=new",
    `--remote-debugging-port=${s.chromePort}`,
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${path.join(s.dir, "chrome-profile")}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-search-engine-choice-screen",
    "--window-size=1280,900",
    ...String(flags["chrome-arg"] ?? "")
      .split(",")
      .filter(Boolean),
    "about:blank",
  ].filter(Boolean);
  const rec = startProc(s, {
    label: "chrome",
    command: CHROME,
    args: chromeArgs,
    cwd: s.dir,
    port: s.chromePort,
  });
  delete s.procs.chrome;
  return rec;
}

async function restartChrome() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  if (!s) die("no run");
  if (s.chrome) await killRec(s.chrome);
  for (let i = 0; i < 20 && listeners(s.chromePort).length; i++)
    await sleep(200);
  s.chrome = startChrome(s, flags);
  writeState(r.statePath, s);
  if (!(await waitHttp(`http://127.0.0.1:${s.chromePort}/json/version`, 20000)))
    die(`Chrome did not answer on :${s.chromePort}`);
  console.log(
    `Chrome restarted on :${s.chromePort} (pid ${s.chrome.pid}) with: ${flags["chrome-arg"] ?? "no extra flags"}`,
  );
}

async function launch() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags, { create: true });
  const existing = readState(r.statePath);
  if (
    existing &&
    Object.values({ chrome: existing.chrome, ...existing.procs }).some(
      (p) => p && alive(p.pid),
    )
  ) {
    die(
      `a run for ${kind} is already up (${r.runId}); run: vi.mjs stop ${kind}`,
    );
  }
  const k = KINDS[kind];
  const portBase = Number(flags["port-base"] ?? k.portBase);
  const chromePort = Number(flags["chrome-port"] ?? k.chrome);
  for (const p of [portBase, chromePort])
    if (PROTECTED_PORTS.includes(p)) die(`port ${p} belongs to the user`);
  for (let i = 0; i < 10; i++)
    if (PROTECTED_PORTS.includes(portBase + i))
      die(`port range ${portBase}-${portBase + 9} overlaps the user's ports`);
  if (listeners(chromePort).length)
    die(`Chrome debug port ${chromePort} is in use; pass --chrome-port`);
  if (!fs.existsSync(CHROME))
    die(`Chrome not found at ${CHROME}; set CHROME_PATH`);
  for (const d of ["apps", "evidence", "logs", "scratch", "chrome-profile"])
    fs.mkdirSync(path.join(r.dir, d), { recursive: true });
  const s = {
    runId: r.runId,
    kind,
    dir: r.dir,
    portBase,
    chromePort,
    registry: `${LIVE_REGISTRY}/r`,
    registryMode: "live",
    procs: {},
    startedAt: new Date().toISOString(),
  };

  if (flags.registry === "local") {
    const rr = path.join(REPO, "apps/registry/public/r");
    console.log("building registry JSON: bun run registry:build");
    const b = spawnSync("bun", ["run", "registry:build"], {
      cwd: REPO,
      encoding: "utf8",
    });
    fs.writeFileSync(
      path.join(r.dir, "logs", "registry-build.log"),
      b.stdout + b.stderr,
    );
    if (b.status !== 0)
      die(
        `registry:build failed; see ${path.join(r.dir, "logs", "registry-build.log")}`,
      );
    // Own port outside the app ranges, so a local registry never collides with a kind that uses all ten app ports.
    const regPort = Number(
      flags["registry-port"] ?? 4100 + Object.keys(KINDS).indexOf(kind),
    );
    if (PROTECTED_PORTS.includes(regPort) || listeners(regPort).length)
      die(`registry port ${regPort} is unavailable; pass --registry-port`);
    startProc(s, {
      label: "registry",
      command: process.execPath,
      args: [
        path.join(SCRIPTS, "registry-local.mjs"),
        "--port",
        String(regPort),
        "--dir",
        rr,
      ],
      cwd: REPO,
      port: regPort,
    });
    s.registry = `http://127.0.0.1:${regPort}/r`;
    s.registryMode = "local";
    if (!(await waitHttp(`http://127.0.0.1:${regPort}/_health`, 10000))) {
      writeState(r.statePath, s);
      die("local registry did not answer; see logs/registry.log");
    }
  }

  // Harness first: it is shared and installed once, outside the repo.
  harnessInstall();

  s.chrome = startChrome(s, flags);
  const chrome = s.chrome;
  delete s.procs.chrome;
  writeState(r.statePath, s);
  fs.writeFileSync(pointer(kind), r.runId);
  if (!(await waitHttp(`http://127.0.0.1:${chromePort}/json/version`, 20000)))
    die(`Chrome did not answer on :${chromePort}; see ${chrome.log}`);
  fs.writeFileSync(path.join(r.dir, "env.sh"), envLines(s) + "\n");
  console.log(`ready: ${kind} run ${r.runId}`);
  console.log(`  dir       ${r.dir}`);
  console.log(`  evidence  ${path.join(r.dir, "evidence")}`);
  console.log(`  chrome    http://127.0.0.1:${chromePort} (pid ${chrome.pid})`);
  console.log(`  ports     ${portBase}-${portBase + 9}`);
  console.log(`  registry  ${s.registry} (${s.registryMode})`);
  console.log(
    `next: eval "$(${path.relative(process.cwd(), path.join(SCRIPTS, "vi.mjs"))} env ${kind})"`,
  );
}

function harnessInstall() {
  const h = path.join(HOME, "harness");
  fs.mkdirSync(h, { recursive: true });
  const pkg = path.join(h, "package.json");
  if (!fs.existsSync(pkg))
    fs.writeFileSync(
      pkg,
      JSON.stringify(
        {
          name: "vi-harness",
          private: true,
          type: "commonjs",
          dependencies: {
            "playwright-core": "^1.66.0",
            "axe-core": "^4.14.1",
            pngjs: "^7.0.0",
          },
        },
        null,
        2,
      ),
    );
  const need = ["playwright-core", "axe-core", "pngjs"].filter(
    (m) => !fs.existsSync(path.join(h, "node_modules", m)),
  );
  if (!need.length) return h;
  console.log(`installing harness (${need.join(", ")}) into ${h}`);
  const r = spawnSync(
    "npm",
    ["install", "--no-audit", "--no-fund", "--silent"],
    { cwd: h, stdio: "inherit" },
  );
  if (r.status !== 0) die("npm install failed in the harness directory");
  return h;
}

function showEnv() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  if (!s) die(`no state for ${kind} in ${r.dir}`);
  console.log(envLines(s));
}

async function serve() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  if (!s) die("no run");
  const app = path.resolve(flags.app ?? die("--app <dir> is required"));
  const port = Number(flags.port ?? die("--port is required"));
  const label = flags.label ?? path.basename(app);
  if (!port || port < s.portBase || port > s.portBase + 9)
    die(
      `port ${port} is outside this kind's range ${s.portBase}-${s.portBase + 9}`,
    );
  const next = fs.existsSync(path.join(app, ".next/BUILD_ID"));
  const dist = fs.existsSync(path.join(app, "dist"));
  if (!next && !dist)
    die(
      `no production build in ${app} (.next/BUILD_ID or dist/ missing); build it first`,
    );
  const bin = (n) => path.join(app, "node_modules/.bin", n);
  const [command, args] = next
    ? [bin("next"), ["start", "-p", String(port), "-H", "127.0.0.1"]]
    : [
        bin("vite"),
        [
          "preview",
          "--port",
          String(port),
          "--strictPort",
          "--host",
          "127.0.0.1",
        ],
      ];
  const env = flags.env
    ? Object.fromEntries(
        String(flags.env)
          .split(",")
          .map((kv) => kv.split("=")),
      )
    : {};
  startProc(s, { label, command, args, cwd: app, port, env });
  writeState(r.statePath, s);
  const ok = await waitHttp(`http://127.0.0.1:${port}/`, 60000);
  if (!ok)
    die(`${label} did not answer on :${port}; see ${s.procs[label].log}`);
  console.log(
    `serving ${label} on http://127.0.0.1:${port}/ (pid ${s.procs[label].pid})`,
  );
}

async function runBg() {
  const { flags, pos, after } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  if (!s) die("no run");
  if (!after.length)
    die(
      "usage: vi.mjs run <kind> --label L [--port P] [--env K=V,K=V] [--cwd D] -- <command...>",
    );
  const label = flags.label ?? die("--label is required");
  const port = flags.port ? Number(flags.port) : undefined;
  if (port && (port < s.portBase || port > s.portBase + 9))
    die(
      `port ${port} is outside this kind's range ${s.portBase}-${s.portBase + 9}`,
    );
  const env = flags.env
    ? Object.fromEntries(
        String(flags.env)
          .split(",")
          .map((kv) => [
            kv.slice(0, kv.indexOf("=")),
            kv.slice(kv.indexOf("=") + 1),
          ]),
      )
    : {};
  const rec = startProc(s, {
    label,
    command: after[0],
    args: after.slice(1),
    cwd: path.resolve(flags.cwd ?? process.cwd()),
    env,
    port,
  });
  writeState(r.statePath, s);
  if (port && !(await waitHttp(`http://127.0.0.1:${port}/`, 30000, () => true)))
    die(`${label} did not open :${port}; see ${rec.log}`);
  console.log(
    `started ${label} pid ${rec.pid}${port ? ` on :${port}` : ""}; log ${rec.log}`,
  );
}

async function doctor() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  let bad = 0;
  const ok = (m) => console.log(`  ok    ${m}`);
  const fail = (m) => {
    bad++;
    console.log(`  FAIL  ${m}`);
  };
  console.log(`doctor ${kind} (${r.runId})`);
  if (!s) {
    fail(`no state at ${r.statePath}`);
    process.exit(1);
  }
  // tools the drive scripts call
  for (const [n, args] of [
    ["node", ["-v"]],
    ["npm", ["-v"]],
    ["bun", ["-v"]],
  ]) {
    const v = spawnSync(n, args, { encoding: "utf8" });
    v.status === 0 ? ok(`${n} ${v.stdout.trim()}`) : fail(`${n} not on PATH`);
  }
  const h = path.join(HOME, "harness/node_modules");
  ["playwright-core", "axe-core", "pngjs"].every((m) =>
    fs.existsSync(path.join(h, m)),
  )
    ? ok("harness installed")
    : fail("harness missing: run vi.mjs harness");
  // Chrome: ours, alive, and the debug port is served by our group
  if (!s.chrome || !alive(s.chrome.pid)) fail("Chrome process is not running");
  else if (!portOwned(s.chromePort, s.chrome))
    fail(`:${s.chromePort} is not served by this run's Chrome`);
  else {
    try {
      const v = await (
        await fetch(`http://127.0.0.1:${s.chromePort}/json/version`)
      ).json();
      ok(`Chrome ${v.Browser} on :${s.chromePort}`);
    } catch {
      fail(`Chrome does not answer on :${s.chromePort}`);
    }
  }
  // every recorded process alive, and its port owned by us
  for (const [label, rec] of Object.entries(s.procs)) {
    if (!alive(rec.pid)) {
      fail(`${label}: pid ${rec.pid} is gone (see ${rec.log})`);
      continue;
    }
    if (rec.port && !portOwned(rec.port, rec)) {
      fail(`${label}: :${rec.port} is not served by pid ${rec.pid}`);
      continue;
    }
    ok(`${label} pid ${rec.pid}${rec.port ? ` on :${rec.port}` : ""}`);
  }
  // registry: reachable, and every registryDependencies URL stays inside the registry under test
  try {
    const res = await fetch(`${s.registry}/feedback.json`);
    const j = await res.json();
    res.status === 200
      ? ok(`registry ${s.registry} (${s.registryMode}) serves feedback.json`)
      : fail(`registry returned ${res.status}`);
    const deps = [];
    for (const n of ["feedback", "floating-feedback"])
      deps.push(
        ...((await (await fetch(`${s.registry}/${n}.json`)).json())
          .registryDependencies ?? []),
      );
    const urls = deps.filter((d) => /^https?:/.test(d));
    const origin = new URL(s.registry).origin;
    const stray = urls.filter((u) => !u.startsWith(origin));
    stray.length
      ? fail(`registryDependencies leave ${origin}: ${stray.join(", ")}`)
      : ok(
          `registryDependencies stay on ${origin} (${urls.length} URL deps checked)`,
        );
    void j;
  } catch (e) {
    fail(`registry unreachable: ${e.message}`);
  }
  // the user's ports are never ours
  for (const p of PROTECTED_PORTS)
    Object.values(s.procs).some((x) => x.port === p) &&
      fail(`run holds protected port ${p}`);
  console.log(bad ? `doctor: ${bad} problem(s)` : "doctor: ok");
  process.exit(bad ? 1 : 0);
}

async function stop() {
  const { flags, pos } = parse(rest);
  const kind = pos[0];
  const r = resolveRun(kind, flags);
  const s = readState(r.statePath);
  if (!s) {
    console.log(`nothing to stop for ${kind}`);
    return;
  }
  const only = flags.label;
  for (const [label, rec] of Object.entries(s.procs)) {
    if (only && only !== label) continue;
    console.log(
      `stop ${label} pid ${rec.pid}: ${(await killRec(rec)) ? "stopped" : "not running"}`,
    );
    delete s.procs[label];
  }
  if (!only) {
    if (s.chrome)
      console.log(
        `stop chrome pid ${s.chrome.pid}: ${(await killRec(s.chrome)) ? "stopped" : "not running"}`,
      );
    delete s.chrome;
    fs.rmSync(path.join(r.dir, "chrome-profile"), {
      recursive: true,
      force: true,
    });
    if (flags["purge-apps"]) {
      fs.rmSync(path.join(r.dir, "apps"), { recursive: true, force: true });
      console.log("removed apps/");
    }
    s.stoppedAt = new Date().toISOString();
    try {
      fs.rmSync(pointer(kind));
    } catch {}
  }
  writeState(r.statePath, s);
  console.log(`evidence kept: ${path.join(r.dir, "evidence")}`);
  console.log(`logs kept:     ${path.join(r.dir, "logs")}`);
}

function ports() {
  for (const [k, v] of Object.entries(KINDS))
    console.log(
      `${k.padEnd(15)} apps ${v.portBase}-${v.portBase + 9}  chrome ${v.chrome}`,
    );
  console.log(
    "never use: 3000 (user's dev server), 3300 (docs), 3107 (verify-sentimeter)",
  );
}

const HELP = `vi.mjs <command> <kind> [flags]
  launch <kind> [--run-id ID] [--registry live|local] [--registry-port N] [--port-base N] [--chrome-port N] [--chrome-arg a,b] [--headed]
  env <kind>                     print VI_* exports (eval it)
  doctor <kind>                  read-only health check
  serve <kind> --app DIR --port P [--label L] [--env K=V,..]   production server for a built app
  run <kind> --label L [--port P] [--env K=V,..] [--cwd D] -- cmd...   background process (backend, local server)
  chrome <kind> [--chrome-arg a,b]   restart this run's Chrome with other flags (caret browsing for selection tests)
  stop <kind> [--label L] [--purge-apps]   stop what this run started; evidence and logs stay
  harness                        install playwright-core, axe-core, pngjs outside the repo
  ports                          the port map
kinds: ${Object.keys(KINDS).join(", ")}`;

const table = {
  launch,
  env: showEnv,
  doctor,
  serve,
  run: runBg,
  chrome: restartChrome,
  stop,
  ports,
  harness: () => {
    harnessInstall();
    console.log("harness ready");
  },
};
if (!table[cmd]) {
  console.log(HELP);
  process.exit(cmd ? 2 : 0);
}
await table[cmd]();
