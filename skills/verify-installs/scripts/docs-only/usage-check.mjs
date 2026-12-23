// usage: node usage-check.mjs <next-app-dir> — type-checks the pattern docs' "Usage" snippets as printed.
// Splits each pattern's tsx block on its `// path/file.ts(x)` marker lines into <app>/usage/<slug>/ (the server-action
// import @/app/actions is pointed at the sibling file), runs `tsc --noEmit`, and removes the folder so it never reaches the
// app's own build. The docs' `Logo` placeholder is expected to be missing; any other error exits 1.
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
const app = process.argv[2];
const docs = path.join(process.env.VI_DIR, "docs");
for (const slug of [
  "floating-feedback",
  "report-problem",
  "error-feedback",
  "was-this-helpful",
  "after-task-rating",
  "cancel-flow-survey",
]) {
  const md = fs.readFileSync(path.join(docs, slug + ".md"), "utf8");
  const block = md
    .slice(md.indexOf("## Usage"))
    .match(/```tsx\n([\s\S]*?)```/)?.[1];
  if (!block) {
    console.log(slug, "NO USAGE BLOCK");
    continue;
  }
  const dir = path.join(app, "usage", slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const parts = block
    .split(/^\/\/ (?=[\w./\[\]-]+\.tsx?\s*$)/m)
    .filter(Boolean);
  let n = 0;
  for (const part of parts) {
    const m = part.match(/^([\w./\[\]-]+\.tsx?)\s*\n/);
    if (!m) {
      console.log(slug, "non-file segment skipped");
      continue;
    }
    const file = path.basename(m[1]).replace(/\[|\]/g, "_");
    const body = part
      .slice(m[0].length)
      .replace(/@\/app\/actions/g, `@/usage/${slug}/actions`);
    fs.writeFileSync(path.join(dir, file), body);
    n++;
  }
  console.log(slug, n, "files");
}
const tsc = spawnSync("npx", ["tsc", "--noEmit", "--pretty", "false"], {
  cwd: app,
  encoding: "utf8",
});
fs.rmSync(path.join(app, "usage"), { recursive: true, force: true });
const errors = tsc.stdout
  .split("\n")
  .filter((line) => /error TS\d+/.test(line))
  .filter((line) => !line.includes("Cannot find name 'Logo'"));
const ran = tsc.status === 0 || /error TS\d+/.test(tsc.stdout);
console.log(
  errors.join("\n") || (ran ? "usage snippets type-check" : tsc.stderr),
);
process.exit(ran && errors.length === 0 ? 0 : 1);
