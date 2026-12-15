// Usage: node selftest.mjs <port>  -> injects known defects into a gallery page and confirms check-lib.js reports each one
import { chromium, axePath } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const port = process.argv[2] || String(VI.port(0));
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = await b.newContext({ viewport: { width: 1280, height: 760 } });
await ctx.addInitScript({ path: axePath });
await ctx.addInitScript({ path: `${import.meta.dirname}/check-lib.js` });
const p = await ctx.newPage();
await p.goto(`http://localhost:${port}/?only=emoji-feedback&w=288`, {
  waitUntil: "networkidle",
});
await p.waitForTimeout(600);
await p.evaluate(() => {
  const cell = document.querySelector("[data-cell]");
  cell.insertAdjacentHTML(
    "beforeend",
    `
   <div id="t1" style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">A very long label that cannot fit</div>
   <div id="t2" style="width:60px;height:14px;overflow:hidden">Wrapped text that is taller than its box and gets clipped</div>
   <div id="t3" style="width:400px;background:#eee;color:#bbb">Low contrast text</div>
   <div id="t4" style="font-family:'Courier New';color:#c0392b;border-radius:3px;background:#2ecc71">Wrong font, colour</div>
   <button id="t5" style="width:20px;height:20px" data-slot="feedback-choice">x</button>`,
  );
});
const c = await p.evaluate(() => window.__sm.run());
console.log(
  "overflow",
  c.overflow.map((o) => o.kind + ":" + o.text).slice(0, 4),
);
console.log(
  "clipped ",
  c.clipped.map((o) => o.kind + ":" + o.text).slice(0, 4),
);
console.log(
  "contrast",
  c.axe.contrast.map((v) => v.nodes.length + " nodes"),
);
console.log(
  "offFont ",
  c.theme.offFont.map((o) => o.family),
  "offColour",
  c.theme.offColour.map((o) => o.value).slice(0, 3),
  "offRadius",
  c.theme.offRadius.map((o) => o.value),
);
await ctx.close();
await b.close();
