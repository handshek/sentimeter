// Usage: node requests/summarize.mjs — latest result per (app,widget,scenario) → evidence/matrix.md + stdout failure list
import fs from "node:fs";
import { loadEnv } from "../lib/env.mjs";
const ROOT = loadEnv().dir + "/";
const W = [
  "emoji",
  "like",
  "star",
  "nps",
  "survey",
  "form",
  "response",
  "toast",
  "selection",
  "floating",
  "report",
  "error",
  "helpful",
  "aftertask",
  "cancel",
];
const S = [
  "happy",
  "badjson",
  "http500",
  "slow500",
  "network",
  "abort",
  "slow",
  "dblclick",
  "enter2",
  "edge5000",
  "unicode",
  "whitespace",
  "html",
  "navsoft",
  "navhard",
  "nosubmit",
];
const APPS = ["vite", "next"].filter((a) =>
  fs.existsSync(`${ROOT}evidence/results/${a}.jsonl`),
);
if (!APPS.length) {
  console.error(
    "no results in " + ROOT + "evidence/results; run requests/run.mjs first",
  );
  process.exit(1);
}
const latest = {};
for (const app of APPS)
  for (const l of fs
    .readFileSync(`${ROOT}evidence/results/${app}.jsonl`, "utf8")
    .trim()
    .split("\n")) {
    const r = JSON.parse(l);
    latest[`${app}|${r.widget}|${r.scenario}`] = r;
  }
let md = "";
for (const app of APPS) {
  md += `\n### ${app}\n\n| widget | ${S.join(" | ")} |\n|---|${S.map(() => "---").join("|")}|\n`;
  for (const w of W)
    md += `| ${w} | ${S.map((s) => {
      const r = latest[`${app}|${w}|${s}`];
      return !r ? "–" : r.pass ? "✅" : "❌";
    }).join(" | ")} |\n`;
}
fs.writeFileSync(`${ROOT}evidence/matrix.md`, md);
for (const [k, r] of Object.entries(latest))
  if (!r.pass)
    console.log(
      k,
      "::",
      r.checks
        .filter((c) => !c.ok)
        .map((c) => c.msg)
        .join(" ; ")
        .slice(0, 300),
    );
console.log(md);
