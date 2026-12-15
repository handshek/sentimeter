// Usage: node add-rewrite.mjs <next.config.ts> <backend-port>
// Adds an /api -> backend rewrite to the config create-next-app wrote, keeping everything else in it (the generated
// config carries the Tailwind loader, so replacing the file breaks the build).
import fs from "node:fs";
const [file, port] = process.argv.slice(2);
let t = fs.readFileSync(file, "utf8");
if (t.includes("rewrites")) process.exit(0);
const next = t.replace(
  /const nextConfig: NextConfig = \{/,
  `const nextConfig: NextConfig = {\n  async rewrites() { return [{ source: "/api/:path*", destination: "http://127.0.0.1:${port}/api/:path*" }]; },`,
);
if (next === t) {
  console.error("could not find `const nextConfig: NextConfig = {` in " + file);
  process.exit(1);
}
fs.writeFileSync(file, next);
