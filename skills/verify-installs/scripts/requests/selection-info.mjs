// Usage: node requests/selection-info.mjs <vite|next> — dump selection info after triple-clicking #p3
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const APP = process.argv[2],
  PORT = VI.port(APP === "next" ? 1 : 3);
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
const page = await ctx.newPage();
await page.goto(`http://127.0.0.1:${PORT}/?w=selection`);
await page.waitForTimeout(800);
for (const id of ["#p2", "#p3"]) {
  await page.locator(id).click({ clickCount: 3 });
  await page.waitForTimeout(500);
  console.log(
    APP,
    id,
    await page.evaluate(() => {
      const s = getSelection();
      const r = s.getRangeAt(0);
      return {
        len: s.toString().length,
        startIn:
          r.startContainer.parentElement?.id || r.startContainer.nodeName,
        endIn:
          r.endContainer.nodeName +
          ":" +
          (r.endContainer.id || r.endContainer.parentElement?.id),
        toolbar: !!document.querySelector("[role=toolbar]"),
        p3len: document.querySelector("#p3").textContent.length,
      };
    }),
  );
}
await ctx.close();
await b.close();
