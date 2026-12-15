// Usage: PORT=<port> LOG=<file.jsonl> node requests/backend.mjs   (vi.mjs run starts it; needs no dependencies)
// Feedback backend: appends every request to LOG as a JSON line; POST /api/control {mode} switches behaviour.
// Modes: ok | http500 | slow (3s then ok) | slow500 (3s then 500) | network (destroy socket) | badjson (200, invalid JSON body)
import http from "node:http";
import fs from "node:fs";
const PORT = Number(process.env.PORT),
  LOG = process.env.LOG;
let mode = "ok",
  seq = 0;
const send = (res, code, body, type = "application/json") => {
  res.writeHead(code, { "content-type": type });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};
http
  .createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const url = req.url.split("?")[0];
      if (url === "/api/control") {
        if (req.method === "POST") mode = JSON.parse(raw).mode;
        return send(res, 200, { mode });
      }
      if (url === "/api/log/reset") {
        fs.writeFileSync(LOG, "");
        seq = 0;
        return send(res, 200, { ok: true });
      }
      if (url === "/api/log") {
        const lines = fs.existsSync(LOG)
          ? fs
              .readFileSync(LOG, "utf8")
              .split("\n")
              .filter(Boolean)
              .map((l) => JSON.parse(l))
          : [];
        return send(res, 200, lines);
      }
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch {}
      const effective = url === "/api/step" ? "ok" : mode;
      fs.appendFileSync(
        LOG,
        JSON.stringify({
          seq: ++seq,
          ts: new Date().toISOString(),
          widget: req.headers["x-widget"] ?? null,
          method: req.method,
          url,
          mode: effective,
          headers: req.headers,
          raw,
          body: parsed,
        }) + "\n",
      );
      const respond = () => {
        if (effective === "http500") return send(res, 500, { error: "boom" });
        if (effective === "slow500")
          return send(res, 500, { error: "boom after delay" });
        if (effective === "badjson")
          return send(res, 200, "{not json<<<", "application/json");
        return send(res, 200, { ok: true });
      };
      if (effective === "network") return req.socket.destroy();
      if (effective === "slow" || effective === "slow500")
        return void setTimeout(respond, 3000);
      respond();
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log("backend on", PORT, "log", LOG));
