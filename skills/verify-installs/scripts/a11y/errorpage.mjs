// Usage: node errorpage.mjs — error page pattern (rendered at /w/error-page) plus real error boundary at /boom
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
const W = "error-page";
const br = await browser();
await setFail(false);
await clearLog();
{
  const { ctx, page } = await open(br, W);
  await snap(page, W, "01-idle");
  const tr = [];
  for (let i = 0; i < 3; i++) {
    await key(page, "Tab");
    const f = await focusInfo(page);
    tr.push(f.lost ? "<body>" : `${f.name || f.tag}(${f.rect.w}x${f.rect.h})`);
  }
  L("tab order", JSON.stringify(tr));
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await tabTo(page, /Try again/);
  await F(page, "Try again");
  await ringDiff(page, W, "try-again");
  L(
    "Send enabled before note?",
    await page.evaluate(() => {
      const b = document.querySelector("[data-slot=feedback-send]");
      return b
        ? b.disabled || b.getAttribute("aria-disabled")
        : "no send button yet";
    }),
  );
  await key(page, "Tab");
  await F(page, "note");
  await ringDiff(page, W, "note");
  await snap(page, W, "02-note-focus");
  await type(page, "I was exporting invoices");
  await snap(page, W, "03-typed");
  L("tab", JSON.stringify(await tabTo(page, /Send/)));
  await F(page, "at Send");
  await ringDiff(page, W, "send");
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W, "04-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "05-sent");
  await F(page, "thanks");
  L("live", JSON.stringify(await liveLog(page)));
  L("server", JSON.stringify((await server()).log.at(-1)));
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
await setFail(true);
{
  // error + retry (sendReport patched in scratch app to POST /api/feedback; installed version only console.info's)
  const { ctx, page } = await open(br, W);
  await tabTo(page, /What were you/);
  await type(page, "will fail");
  await tabTo(page, /Send/);
  await key(page, "Enter");
  await page.waitForTimeout(2300);
  await F(page, "after error");
  await snap(page, W, "06-error");
  L("live", JSON.stringify(await liveLog(page)));
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(2600);
  await snap(page, W, "07-retry-sent");
  await F(page, "after retry");
  L("server", JSON.stringify((await server()).log.at(-1)));
  await ctx.close();
}
await setFail(false);
// real boundary
{
  const { ctx, page } = await open(br, "boom", { path: "/boom" });
  await tabTo(page, /Break/);
  await key(page, "Enter");
  await page.waitForTimeout(800);
  await F(page, "focus after boundary swaps in");
  await snap(page, "error-boundary", "01-after-throw");
  L("h1", await page.evaluate(() => document.querySelector("h1")?.textContent));
  L("live", JSON.stringify(await liveLog(page)));
  await ctx.close();
}
finish(W);
await br.close();
