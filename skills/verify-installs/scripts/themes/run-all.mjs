// Usage: node run-all.mjs [--only=p01-default-nova,o3-rtl]   (needs the run's Chrome and all apps built)
// Serves each built app on the kind's ten ports (via vi.mjs serve),
// then runs capture.mjs for every preset, plus the three overlays on the default app. 6 captures at a time.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";

import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const presets = JSON.parse(fs.readFileSync(`${ROOT}/presets.json`, "utf8"));
const only = (process.argv.find((a) => a.startsWith("--only=")) || "")
  .split("=")[1]
  ?.split(",");
const servers = {};
// Servers go through vi.mjs, so they are recorded by PID and `vi.mjs stop themes` can always find them.
const VIJS = `${VI.scripts}/vi.mjs`;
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
  servers[id] = { port };
}
function stop(id) {
  if (servers[id])
    execFileSync(VIJS, ["stop", VI.kind, "--label", id], { stdio: "inherit" });
  delete servers[id];
}
function capture(variant, port, overlay) {
  return new Promise((resolve) => {
    const log = fs.openSync(`${ROOT}/logs/capture-${variant}.log`, "w");
    const args = ["capture.mjs", variant, String(port)];
    if (overlay) args.push(overlay);
    const c = spawn("node", args, {
      cwd: import.meta.dirname,
      stdio: ["ignore", log, log],
    });
    c.on("close", (code) => {
      console.log(
        new Date().toISOString(),
        variant,
        code === 0 ? "captured" : `FAILED ${code}`,
      );
      resolve();
    });
  });
}
async function pool(jobs, n) {
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < jobs.length) await jobs[i++]();
    }),
  );
}

const ids = presets.map((p) => p.id);
const first = ids.slice(0, 10),
  later = ids.slice(10);
const want = (v) => !only || only.includes(v);
first.forEach((id, i) => serve(id, VI.port(i)));
const jobs = [
  ...first.filter(want).map((id) => () => capture(id, servers[id].port)),
  ...[
    ["o1-large-type", "large"],
    ["o2-tight-type", "tight"],
    ["o3-rtl", "rtl"],
  ]
    .filter(([v]) => want(v))
    .map(
      ([v, o]) =>
        () =>
          capture(v, servers[ids[0]].port, o),
    ),
];
await pool(jobs, 6);
// phase 2: reuse two ports for the remaining presets
later.forEach((id, i) => {
  stop(first[1 + i]);
  serve(id, VI.port(1 + i));
});
await pool(
  later.filter(want).map((id) => () => capture(id, servers[id].port)),
  2,
);
Object.keys(servers).forEach(stop);
console.log("all done");
