// Usage: node static-scan.mjs  -> scans installed widget source in every app for hard-coded colours, fonts, radii; writes $VI_EVID/data/static-scan.json
import fs from "node:fs";
import path from "node:path";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const PALETTE =
  "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|black|white";
const RULES = [
  ["hex-colour", /#[0-9a-fA-F]{3,8}\b/g],
  ["colour-function", /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g],
  [
    "tailwind-palette-colour",
    new RegExp(
      `\\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|shadow|divide|accent|caret|decoration)-(?:${PALETTE})(?:-\\d{2,3})?(?:/\\d+)?\\b`,
      "g",
    ),
  ],
  ["font-family-literal", /font-\[|font-family|font-(?:serif|mono)\b/g],
  ["literal-radius", /rounded(?:-[a-z]{1,2})?-\[[^\]]+\]/g],
  ["literal-font-size", /text-\[[0-9.]+(?:px|rem)\]/g],
];
const out = {};
for (const app of fs
  .readdirSync(`${ROOT}/apps`)
  .filter((d) => /^p\d\d-/.test(d))) {
  const files = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = `${d}/${f.name}`;
      if (f.isDirectory()) walk(p);
      else if (/\.tsx$/.test(f.name)) files.push(p);
    }
  };
  for (const d of ["components/ui/feedback.tsx", "components/ui/survey.tsx"])
    files.push(`${ROOT}/apps/${app}/${d}`);
  walk(`${ROOT}/apps/${app}/components/sentimeter`);
  files.push(`${ROOT}/apps/${app}/app/error.tsx`);
  out[app] = [];
  for (const f of files) {
    fs.readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        for (const [rule, re] of RULES)
          for (const m of line.matchAll(re))
            out[app].push({
              rule,
              match: m[0],
              file: path.relative(`${ROOT}/apps/${app}`, f),
              line: i + 1,
              text: line.trim().slice(0, 140),
            });
      });
  }
}
fs.mkdirSync(`${ROOT}/evidence/data`, { recursive: true });
fs.writeFileSync(
  `${ROOT}/evidence/data/static-scan.json`,
  JSON.stringify(out, null, 1),
);
const p1 = out["p01-default-nova"];
const byRule = {};
p1.forEach((x) => (byRule[x.rule] = (byRule[x.rule] || 0) + 1));
console.log("p01:", byRule);
p1.filter(
  (x) =>
    !["literal-radius", "literal-font-size", "font-family-literal"].includes(
      x.rule,
    ),
)
  .slice(0, 40)
  .forEach((x) =>
    console.log(x.rule, x.file + ":" + x.line, x.match, "|", x.text),
  );
console.log("--- font/radius literals");
p1.filter((x) => ["literal-radius", "font-family-literal"].includes(x.rule))
  .slice(0, 25)
  .forEach((x) => console.log(x.rule, x.file + ":" + x.line, x.match));
