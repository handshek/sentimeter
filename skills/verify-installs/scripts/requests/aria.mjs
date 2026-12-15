// Usage: node requests/aria.mjs <vite|next> <widget> [more widgets]  — prints the aria snapshot of a widget page
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const base = {
  vite: `http://127.0.0.1:${VI.port(3)}`,
  next: `http://127.0.0.1:${VI.port(1)}`,
}[process.argv[2]];
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = b.contexts()[0] ?? (await b.newContext());
const page = await ctx.newPage();
for (const w of process.argv.slice(3)) {
  await page.goto(`${base}/?w=${w}`);
  await page.waitForTimeout(800);
  console.log("=====", w);
  console.log(await page.locator("#widget-root").ariaSnapshot());
}
await page.close();
await b.close();
