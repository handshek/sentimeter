// Usage: node requests/selection-bar-tall.mjs <vite|next> — selection bar when the selection is taller than the viewport
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const APP = process.argv[2] ?? "vite",
  PORT = VI.port(APP === "next" ? 1 : 3);
const b = await chromium.connectOverCDP(VI.cdp);
for (const h of [900, 500]) {
  const ctx = await b.newContext({ viewport: { width: 900, height: h } });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?w=selection`);
  await page.waitForTimeout(600);
  const r = await page.locator("#p3").boundingBox();
  await page.locator("#p3").click({ clickCount: 3 });
  await page.waitForTimeout(600);
  console.log(
    "viewport h",
    h,
    "p3 box",
    JSON.stringify(r),
    "toolbar count",
    await page.getByRole("toolbar").count(),
  );
  await page.screenshot({
    path: `${VI.evidence}/shots/${APP}/probe-selection-tall-${h}.png`,
  });
  await ctx.close();
}
await b.close();
