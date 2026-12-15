// Usage: node selection.mjs — keyboard text selection (caret placed via JS, then real Shift+Arrow keys) + toolbar + card flow
import {
  browser,
  open,
  key,
  type,
  snap,
  focusInfo,
  ringDiff,
  setFail,
  server,
  clearLog,
  tabTo,
  L,
  F,
  liveLog,
  finish,
} from "./lib.mjs";
const W = "selection";
const br = await browser();
await setFail(false);
await clearLog();
const caretAt = (page) =>
  page.evaluate(() => {
    document
      .querySelector("[tabindex='-1']:not(main)")
      ?.focus({ preventScroll: true });
    const p = document.querySelector("article p");
    const t = p.firstChild;
    const s = getSelection();
    s.collapse(t, 0);
  });
const selText = (page) => page.evaluate(() => getSelection().toString());
const select = async (page, n = 12) => {
  await caretAt(page);
  for (let i = 0; i < n; i++) await page.keyboard.press("Shift+ArrowRight");
  await page.waitForTimeout(500);
};
{
  const { ctx, page } = await open(br, W);
  await snap(page, W, "01-idle");
  await select(page);
  L("selection:", JSON.stringify(await selText(page)));
  await snap(page, W, "02-toolbar");
  L("live", JSON.stringify(await liveLog(page)));
  L(
    "toolbar AX name",
    await page.evaluate(() =>
      document.querySelector("[role=toolbar]")?.getAttribute("aria-label"),
    ),
  );
  await F(page, "focus before Tab (selection active)");
  await key(page, "Tab");
  await F(page, "Tab 1");
  await ringDiff(page, W, "toolbar-btn");
  await key(page, "Tab");
  await F(page, "Tab 2");
  await key(page, "Shift+Tab");
  await F(page, "Shift+Tab back to Suggest edit");
  L("selection still held after Tab?", JSON.stringify(await selText(page)));
  const f = await focusInfo(page);
  await key(page, "Enter");
  await page.waitForTimeout(600);
  await F(page, "after Enter (card)");
  await snap(page, W, "03-card");
  L("live", JSON.stringify(await liveLog(page)));
  await type(page, "fix this typo");
  await snap(page, W, "04-typed");
  L("tab", JSON.stringify(await tabTo(page, /Send/)));
  await F(page, "at Send");
  await ringDiff(page, W, "send");
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W, "05-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "06-sent");
  await F(page, "thanks");
  L("server", JSON.stringify((await server()).log.at(-1)));
  await page.waitForTimeout(2600);
  await F(page, "after auto-close");
  await snap(page, W, "07-closed");
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
{
  // Escape, cancel, tab order in card
  const { ctx, page } = await open(br, W);
  await select(page);
  await key(page, "Escape");
  await page.waitForTimeout(300);
  L(
    "Escape closes toolbar?",
    await page.evaluate(() => !document.querySelector("[role=toolbar]")),
  );
  await F(page, "focus after Escape");
  await select(page);
  await key(page, "Tab");
  await key(page, "Tab");
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await F(page, "report card");
  const tr = [];
  for (let i = 0; i < 6; i++) {
    await key(page, "Tab");
    const f = await focusInfo(page);
    tr.push(f.lost ? "<body>" : f.name || f.tag);
  }
  L("card tab cycle", JSON.stringify(tr));
  await key(page, "Escape");
  await page.waitForTimeout(500);
  await F(page, "after Escape in card");
  await ctx.close();
}
await setFail(true);
{
  const { ctx, page } = await open(br, W);
  await select(page);
  await key(page, "Tab");
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await type(page, "err");
  await tabTo(page, /Send/);
  await key(page, "Enter");
  await page.waitForTimeout(2300);
  await F(page, "after error");
  await snap(page, W, "08-error");
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(2600);
  await snap(page, W, "09-retry-sent");
  await F(page, "after retry");
  L("live", JSON.stringify(await liveLog(page)));
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
await setFail(false);
finish(W);
await br.close();
