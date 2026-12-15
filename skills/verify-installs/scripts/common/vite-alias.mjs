// Usage: node vite-alias.mjs <app-dir>
// Adds "@/*" -> ./src/* to the three places a Vite template needs it: compilerOptions.paths in tsconfig.json (the file
// shadcn's alias check reads), tsconfig.app.json (the file `tsc -b` checks for src/), and the Vite resolve.alias.
// Text edits, so the JSONC comments in the template survive. Baseurl is not used: TypeScript 7 removed it.
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
const paths = `"paths": { "@/*": ["./src/*"] },`;
const addToTsconfig = (file) => {
  let t = fs.readFileSync(file, "utf8");
  if (/"paths"\s*:/.test(t)) return "already";
  if (/"compilerOptions"\s*:\s*\{/.test(t))
    t = t.replace(/"compilerOptions"\s*:\s*\{/, (m) => `${m}\n    ${paths}`);
  else t = t.replace(/\{/, `{\n  "compilerOptions": { ${paths} },`);
  fs.writeFileSync(file, t);
  return "ok";
};
const res = {};
for (const f of ["tsconfig.json", "tsconfig.app.json"])
  res[f] = fs.existsSync(path.join(app, f))
    ? addToTsconfig(path.join(app, f))
    : "missing";
const vc = ["vite.config.ts", "vite.config.js"]
  .map((f) => path.join(app, f))
  .find(fs.existsSync);
if (vc) {
  let t = fs.readFileSync(vc, "utf8");
  if (!t.includes('"@": path')) {
    t = `import path from "node:path"\n${t}`.replace(
      /defineConfig\(\{/,
      `defineConfig({\n  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },`,
    );
    fs.writeFileSync(vc, t);
    res[path.basename(vc)] = "ok";
  } else res[path.basename(vc)] = "already";
}
console.log(JSON.stringify(res));
