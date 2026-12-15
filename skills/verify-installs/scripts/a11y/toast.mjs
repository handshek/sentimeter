// Usage: node toast.mjs — key-only toast feedback: appear, reach, open form, send, error/retry, dismiss, Escape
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
const W = "toast";
const br = await browser();
await setFail(false);
await clearLog();
const trig = (page) =>
  page.evaluate(() => document.activeElement?.id === "fail-btn");
async function start(page) {
  await tabTo(page, /Simulate/);
  await key(page, "Enter");
  await page.waitForTimeout(600);
}
{
  const { ctx, page } = await open(br, W);
  await snap(page, W, "01-idle");
  await start(page);
  await F(page, "after Enter on trigger");
  await snap(page, W, "02-toast");
  L("live", JSON.stringify(await liveLog(page)));
  L(
    "Tab forward x3 from trigger",
    JSON.stringify(await tabTo(page, /nomatch/, { max: 3 })),
  );
  await tabTo(page, /Simulate/); // back on trigger
  const r = await tabTo(page, /Tell us/, { back: true, max: 4 });
  L("Shift+Tab to Tell us", JSON.stringify(r));
  await F(page, "at Tell us");
  await ringDiff(page, W, "tell-us");
  await key(page, "Enter");
  await page.waitForTimeout(600);
  await F(page, "after Tell us (form)");
  await snap(page, W, "03-form");
  await type(page, "toast note");
  await snap(page, W, "04-typed");
  L("tab", JSON.stringify(await tabTo(page, /Send/)));
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W, "05-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "06-sent");
  await F(page, "thanks");
  L("server", JSON.stringify((await server()).log.at(-1)));
  await page.waitForTimeout(2500);
  await F(page, "after auto close");
  L("focus returned to trigger?", await trig(page));
  await snap(page, W, "07-closed");
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
{
  // dismiss via Escape and via Dismiss button; close button in form
  const { ctx, page } = await open(br, W);
  await page.evaluate(() => sessionStorage.clear());
  await start(page);
  await key(page, "Escape");
  await page.waitForTimeout(400);
  await F(page, "after Escape on toast");
  L("focus returned to trigger?", await trig(page));
  await ctx.close();
}
{
  const { ctx, page } = await open(br, W);
  await start(page);
  await tabTo(page, /Simulate/);
  await tabTo(page, /Dismiss/, { back: true, max: 4 });
  await F(page, "at Dismiss");
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await F(page, "after Dismiss");
  L("focus returned to trigger?", await trig(page));
  await ctx.close();
}
await setFail(true);
{
  const { ctx, page } = await open(br, W);
  await start(page);
  await tabTo(page, /Simulate/);
  await tabTo(page, /Tell us/, { back: true, max: 4 });
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await type(page, "err");
  await tabTo(page, /Send/);
  await key(page, "Enter");
  await page.waitForTimeout(2300);
  await F(page, "after error");
  await snap(page, W, "08-error");
  await key(page, "Escape");
  await page.waitForTimeout(300);
  L(
    "Escape while error: form still open?",
    await page.evaluate(
      () => !!document.querySelector("[data-slot=feedback-toast]"),
    ),
  );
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
