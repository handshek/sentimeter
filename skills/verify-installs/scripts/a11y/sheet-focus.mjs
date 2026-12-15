// Usage: node sheet-focus.mjs — phone-width floating sheet: where does focus go after auto-close (after a Retry)?
import {
  browser,
  open,
  key,
  type,
  focusInfo,
  setFail,
  tabTo,
  L,
  F,
} from "./lib.mjs";
const br = await browser();
await setFail(true);
const { ctx, page } = await open(br, "floating", {
  viewport: { width: 390, height: 844 },
});
await tabTo(page, /^Feedback$/);
await key(page, "Enter");
await page.waitForTimeout(700);
for (let i = 0; i < 6; i++) {
  const f = await focusInfo(page);
  if (f.type === "radio") break;
  await key(page, "Tab");
}
await key(page, "ArrowRight");
await key(page, "Tab");
await type(page, "x");
await tabTo(page, /Send/);
await key(page, "Enter");
await page.waitForTimeout(2300);
await setFail(false);
await key(page, "Enter");
await page.waitForTimeout(6500);
await F(page, "6.5s after Retry");
L(
  "sheet open?",
  await page.evaluate(
    () => !!document.querySelector("[data-slot=sheet-content]"),
  ),
);
await setFail(false);
await ctx.close();
await br.close();
