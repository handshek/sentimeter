// Usage: node rebuild-all.mjs  -> copies template/page.tsx into every app under $VI_APPS and rebuilds them (4 at a time)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const apps = fs.readdirSync(`${ROOT}/apps`).filter((d) => /^p\d\d-/.test(d));
fs.mkdirSync(`${ROOT}/logs`, { recursive: true });
let next = 0;
async function worker() {
  while (next < apps.length) {
    const id = apps[next++];
    fs.copyFileSync(
      `${ROOT}/scripts/template/page.tsx`,
      `${ROOT}/apps/${id}/app/page.tsx`,
    );
    await new Promise((resolve) => {
      const log = fs.openSync(`${ROOT}/logs/rebuild-${id}.log`, "w");
      const c = spawn("npx", ["next", "build"], {
        cwd: `${ROOT}/apps/${id}`,
        stdio: ["ignore", log, log],
      });
      c.on("close", (code) => {
        console.log(id, code === 0 ? "built" : `FAILED (${code})`);
        resolve();
      });
    });
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
