// Usage: node probe.mjs <url> <outJson>  -- after picking the first face in the feedback demo, reports each footer button's
// computed background, colour, font size and height (to detect silent variant/size loss that a submit check cannot see).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const [url, out] = process.argv.slice(2);
const browser = await chromium.connectOverCDP(VI.cdp);
const context = await browser.newContext({
  viewport: { width: 420, height: 900 },
});
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
const sec = page.locator('[data-demo="feedback"]');
await sec
  .locator(
    "button[aria-label], [role=radio], [role=checkbox], label[data-slot=feedback-option], label[data-slot=feedback-choice], label:has(input)",
  )
  .filter({ visible: true })
  .first()
  .click({ timeout: 4000 })
  .catch(() => {});
await page.waitForTimeout(400);
const rows = await sec.locator("button").evaluateAll((els) =>
  els
    .filter((b) => b.offsetParent !== null)
    .map((b) => {
      const cs = getComputedStyle(b);
      return {
        text: (b.textContent || b.getAttribute("aria-label") || "")
          .trim()
          .slice(0, 30),
        variant: b.getAttribute("data-variant"),
        size: b.getAttribute("data-size"),
        bg: cs.backgroundColor,
        color: cs.color,
        fontSize: cs.fontSize,
        height: Math.round(b.getBoundingClientRect().height),
        border: cs.borderTopWidth,
      };
    }),
);
fs.writeFileSync(out, JSON.stringify(rows, null, 2));
rows.forEach((r) => console.log(JSON.stringify(r)));
await page.close();
await context.close();
process.exit(0);
