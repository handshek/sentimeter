// Usage: node peek.mjs <port> <widget|all> [mode light|dark] [width] [overlay] -> /scratch/peek.png (full page screenshot)
import { chromium, axePath } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const [
  port,
  only = "all",
  mode = "light",
  width = "1280",
  overlay = "",
  w = "",
] = process.argv.slice(2);
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = await b.newContext({
  viewport: { width: +width, height: 900 },
  colorScheme: mode,
});
const p = await ctx.newPage();
const q = new URLSearchParams();
if (only !== "all") q.set("only", only);
if (overlay) q.set("overlay", overlay);
if (w) q.set("w", w);
await p.goto(`http://localhost:${port}/?${q}`, { waitUntil: "networkidle" });
await p.waitForTimeout(800);
await p.screenshot({ path: `${VI.dir}/scratch/peek.png`, fullPage: true });
await ctx.close();
await b.close();
