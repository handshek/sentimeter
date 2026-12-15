// usage: node usage-check.mjs <next-app-dir> — type-checks the pattern docs' "Usage" snippets as printed.
// Splits each pattern's tsx block on its `// path/file.ts(x)` marker lines into <app>/usage/<slug>/ (the server-action
// import @/app/actions is pointed at the sibling file), then run `tsc --noEmit` yourself. Errors that name a doc placeholder
// (`Logo`, `...your content`) are the docs' own and are not findings.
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
