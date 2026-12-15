// Usage: node analyze.mjs [code] [variantFilter]  -> prints failure counts by code x variant, and distinct details for one code
import fs from "node:fs";
import { derive } from "./derive.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const [onlyCode, vf] = process.argv.slice(2);
const files = fs
  .readdirSync(`${ROOT}/evidence/data`)
  .filter(
    (f) =>
      f.endsWith(".json") &&
      !f.startsWith("static") &&
      !f.startsWith("summary"),
  );
const tab = {};
const detail = {};
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(`${ROOT}/evidence/data/${f}`, "utf8"));
  if (vf && !d.variant.includes(vf)) continue;
  for (const r of d.results)
    for (const x of derive(r)) {
      const t = (tab[x.code] ||= {});
      t[d.variant] = (t[d.variant] || 0) + 1;
      if (x.code === onlyCode) {
        const k = `${r.widget} | ${x.detail.slice(0, 170)}`;
        const e = (detail[k] ||= {
          n: 0,
          vars: new Set(),
          ex: `${d.variant} ${r.vp} ${r.mode} ${r.state}`,
        });
        e.n++;
        e.vars.add(d.variant.slice(0, 3));
      }
    }
}
for (const [c, t] of Object.entries(tab))
  console.log(
    c.padEnd(8),
    Object.entries(t)
      .map(([v, n]) => `${v.slice(0, 3)}:${n}`)
      .join(" "),
  );
if (onlyCode) {
  console.log("--- " + onlyCode);
  Object.entries(detail)
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 40)
    .forEach(([k, e]) =>
      console.log(
        String(e.n).padStart(4),
        [...e.vars].join(","),
        "|",
        k,
        "|",
        e.ex,
      ),
    );
}
