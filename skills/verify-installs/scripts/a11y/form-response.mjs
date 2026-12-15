// Usage: node form-response.mjs — key-only feedback-form and response-feedback flows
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
const br = await browser();
await setFail(false);
await clearLog();
// ===== feedback-form
let W = "feedback-form";
{
  const { ctx, page } = await open(br, W);
  await snap(page, W, "01-idle");
  L("tab", JSON.stringify(await tabTo(page, /Bug|Idea|Other/)));
  await F(page, "first");
  await key(page, "ArrowRight");
  await F(page, "ArrowRight->Idea");
  await snap(page, W, "02-picked");
  await key(page, "Tab");
  await F(page, "after pick Tab");
  L(
    "send enabled before text?",
    await page.evaluate(() => {
      const b = document.querySelector("[data-slot=feedback-send]");
      return b && (b.disabled || b.getAttribute("aria-disabled"));
    }),
  );
  await type(page, "form note");
  await snap(page, W, "03-typed");
  L("tab", JSON.stringify(await tabTo(page, /Send/)));
  await F(page, "at Send");
  await ringDiff(page, W, "send");
  await key(page, "Enter");
  await page.waitForTimeout(300);
  await snap(page, W, "04-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "05-sent");
  await F(page, "after sent");
  L("server", JSON.stringify((await server()).log.at(-1)));
  L("live", JSON.stringify(await liveLog(page)));
  await ctx.close();
}
await setFail(true);
{
  const { ctx, page } = await open(br, W);
  await tabTo(page, /Bug/);
  await key(page, "Space");
  await F(page, "Space picks");
  await key(page, "Tab");
  await type(page, "will fail");
  await tabTo(page, /Send/);
  await key(page, "Enter");
  await page.waitForTimeout(2300);
  await F(page, "after error");
  await snap(page, W, "06-error");
  L(
    "tab order in error",
    JSON.stringify(await tabTo(page, /nomatch/, { max: 4 })),
  );
  await tabTo(page, /Retry/, { back: true, max: 6 });
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(2600);
  await snap(page, W, "07-retry-sent");
  await F(page, "after retry");
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
finish(W);
// ===== response-feedback
globalThis.__sums = [];
W = "response";
await setFail(false);
{
  // thumbs up sends at once
  const { ctx, page } = await open(br, W);
  await snap(page, W, "01-idle");
  await tabTo(page, /Yes/);
  await F(page, "first");
  await ringDiff(page, W, "yes");
  await key(page, "Space");
  await page.waitForTimeout(300);
  await F(page, "after Space on Yes");
  await snap(page, W, "02-up-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "03-up-sent");
  await F(page, "after up sent");
  L("server", JSON.stringify((await server()).log.at(-1)));
  L("live", JSON.stringify(await liveLog(page)));
  await ctx.close();
}
{
  // thumbs down: arrow moves the pick only; Enter sends it, which opens reasons
  const { ctx, page } = await open(br, W);
  await tabTo(page, /Yes/);
  await key(page, "ArrowRight");
  await page.waitForTimeout(400);
  await F(page, "ArrowRight→No (pending, not sent)");
  await snap(page, W, "04-down-arrowed");
  L("server log len", (await server()).log.length);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await F(page, "after Enter (reasons open)");
  await snap(page, W, "05-reasons-open");
  L("live", JSON.stringify(await liveLog(page)));
  await key(page, "Space");
  await F(page, "reason toggled");
  await key(page, "Tab");
  await key(page, "Space");
  await F(page, "2nd reason toggled");
  await snap(page, W, "06-reasons-picked");
  await key(page, "Tab", 0);
  L("tab", JSON.stringify(await tabTo(page, /Note/)));
  await type(page, "wrong answer");
  await snap(page, W, "07-note-typed");
  {
    const tmp = await open(br, W);
    const p2 = tmp.page;
    await tabTo(p2, /Yes/);
    await key(p2, "ArrowRight");
    await key(p2, "Enter");
    await p2.waitForTimeout(500);
    L("tab", JSON.stringify(await tabTo(p2, /Cancel/)));
    await F(p2, "at Cancel");
    await key(p2, "Enter");
    await p2.waitForTimeout(400);
    await F(p2, "after Cancel");
    await snap(p2, W, "08-after-cancel");
    await tmp.ctx.close();
  }
  L("tab", JSON.stringify(await tabTo(page, /Send/)));
  await F(page, "at Send");
  await ringDiff(page, W, "send");
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W, "09-down-sending");
  await page.waitForTimeout(2300);
  await snap(page, W, "10-down-sent");
  await F(page, "after sent");
  L("server", JSON.stringify((await server()).log.at(-1)));
  await ctx.close();
}
await setFail(true);
{
  const { ctx, page } = await open(br, W);
  await tabTo(page, /Yes/);
  await key(page, "Space");
  await page.waitForTimeout(2400);
  await F(page, "up error");
  await snap(page, W, "11-up-error");
  L("live", JSON.stringify(await liveLog(page)));
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(2600);
  await snap(page, W, "12-up-retry-sent");
  await F(page, "after retry");
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
await setFail(false);
finish(W);
await br.close();
