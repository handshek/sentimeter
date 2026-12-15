#!/usr/bin/env node
// Serves a built registry directory (apps/registry/public/r) as /r/<name>.json and rewrites the live origin inside
// each body to this server's origin, so registryDependencies and `registry:` URLs stay local.
// Usage: registry-local.mjs --port 4168 [--dir <path to public/r>] [--live https://registry.handshek.workers.dev]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const port = Number(arg("port"));
const dir = path.resolve(arg("dir", "apps/registry/public/r"));
const live = arg("live", "https://registry.handshek.workers.dev");
if (!port) {
  console.error("--port is required");
  process.exit(2);
}
if (!fs.existsSync(dir)) {
  console.error(`no registry build at ${dir}; run: bun run registry:build`);
  process.exit(2);
}
const origin = `http://127.0.0.1:${port}`;
let hits = 0;

http
  .createServer((req, res) => {
    const url = new URL(req.url, origin);
    const m = url.pathname.match(/^\/r\/([a-z0-9-]+)\.json$/);
    if (url.pathname === "/_health") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ origin, dir, hits }));
    }
    const file = m && path.join(dir, `${m[1]}.json`);
    if (!file || !fs.existsSync(file)) {
      res.writeHead(404, { "content-type": "application/json" });
      return res.end('{"error":"not found"}');
    }
    hits++;
    console.log(new Date().toISOString(), req.method, url.pathname);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(fs.readFileSync(file, "utf8").split(live).join(origin));
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`local registry ${origin}/r from ${dir}`),
  );
