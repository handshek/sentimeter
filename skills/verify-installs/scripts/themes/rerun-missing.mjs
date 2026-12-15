// Usage: node rerun-missing.mjs [--final]   Finds every (variant, mode, viewport, widget) that is missing, errored, or captured in the wrong
// colour mode, and re-captures just those with `capture.mjs --merge`. Servers for p01-p10 must already be up on the kind's ports (run-all.mjs started them);
// p11/p12 are served here on the ports of p02/p04 once those variants are complete.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";

import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const presets = JSON.parse(fs.readFileSync(`${ROOT}/presets.json`, "utf8"));
const W = [
  "emoji-feedback",
  "emoji-inline",
  "like-dislike",
  "star-rating",
  "nps",
  "survey",
  "feedback-form",
  "response-feedback",
  "toast-feedback",
  "selection-feedback",
  "floating-feedback",
  "report-problem",
  "error-feedback",
  "was-this-helpful",
  "after-task-rating",
  "cancel-flow-survey",
];
const VPS = ["390", "1280", "c288"],
  MODES = ["light", "dark"];
const PORT = Object.fromEntries(
  presets.slice(0, 10).map((p, i) => [p.id, VI.port(i)]),
);
const OVER = {
  "o1-large-type": "large",
  "o2-tight-type": "tight",
  "o3-rtl": "rtl",
};
Object.keys(OVER).forEach((o) => (PORT[o] = VI.port(0)));
const VIJS = `${VI.scripts}/vi.mjs`;

function missing(variant) {
  const f = `${ROOT}/evidence/data/${variant}.json`;
  const recs = fs.existsSync(f)
    ? JSON.parse(fs.readFileSync(f, "utf8")).results
    : [];
  const jobs = [];
  for (const mode of MODES)
    for (const vp of VPS) {
      const need = W.filter((w) => {
        const rs = recs.filter(
          (r) => r.widget === w && r.vp === vp && r.mode === mode,
        );
        const idle = rs.find((r) => r.state === "idle");
        if (!idle || !idle.checks) return true;
        if (idle.checks.theme.dark !== (mode === "dark")) return true;
        return rs.some((r) => r.actionError);
      });
      if (need.length) jobs.push({ mode, vp, need });
    }
  return jobs;
}
function run(variant, port, overlay, job) {
  return new Promise((resolve) => {
    const args = ["capture.mjs", variant, String(port)];
    if (overlay) args.push(overlay);
    args.push(
      `--modes=${job.mode}`,
      `--vps=${job.vp}`,
      `--widgets=${job.need.join(",")}`,
      "--merge",
    );
    const log = fs.openSync(`${ROOT}/logs/rerun-${variant}.log`, "a");
    spawn("node", args, {
      cwd: import.meta.dirname,
      stdio: ["ignore", log, log],
    }).on("close", () => {
      console.log(
        new Date().toISOString().slice(11, 19),
        variant,
        job.mode,
        job.vp,
        `${job.need.length} widgets`,
      );
      resolve();
    });
  });
}
async function variantLoop(variant, port, overlay) {
  for (const job of missing(variant)) await run(variant, port, overlay, job);
}
function serve(id, port) {
  execFileSync(
    VIJS,
    [
      "serve",
      VI.kind,
      "--app",
      `${ROOT}/apps/${id}`,
      "--port",
      String(port),
      "--label",
      id,
    ],
    { stdio: "inherit" },
  );
}

const first = presets.slice(0, 10).map((p) => p.id);
const late = presets.slice(10).map((p) => p.id);
const swapped = []; // [freed variant, new variant]
const tasks = [];
for (const id of first) {
  tasks.push(
    (async () => {
      await variantLoop(id, PORT[id]);
      // p02 and p04 free their ports for the last two presets
      const idx = id === presets[1].id ? 0 : id === presets[3].id ? 1 : -1;
      if (idx >= 0 && !process.argv.includes("--no-swap")) {
        try {
          execFileSync(VIJS, ["stop", VI.kind, "--label", id], {
            stdio: "inherit",
          });
        } catch {}
        await new Promise((r) => setTimeout(r, 1500));
        serve(late[idx], PORT[id]);
        await new Promise((r) => setTimeout(r, 6000));
        await variantLoop(late[idx], PORT[id]);
      }
    })(),
  );
}
for (const [o, ov] of Object.entries(OVER))
  tasks.push(variantLoop(o, VI.port(0), ov));
await Promise.all(tasks);
console.log("rerun pass complete");
