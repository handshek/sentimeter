// Usage: node survey.mjs — key-only survey: all steps Back/Next/Finish, error+Retry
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
const W = "survey";
const br = await browser();
await setFail(false);
await clearLog();
const { ctx, page } = await open(br, W);
await snap(page, W, "s1-idle");
L("tab1", JSON.stringify(await tabTo(page, /Awful|Bad|Okay|Good|Great/)));
await F(page, "s1 first radio");
await ringDiff(page, W, "s1-radio");
await key(page, "ArrowRight", 3);
await F(page, "s1 picked");
await snap(page, W, "s1-picked");
L("tab Next", JSON.stringify(await tabTo(page, /Next/)));
await F(page, "at Next");
await ringDiff(page, W, "next");
await key(page, "Enter");
await page.waitForTimeout(500);
await F(page, "after Next (step2)");
await snap(page, W, "s2-idle");
L("live", JSON.stringify(await liveLog(page)));
// step 2 NPS
L("tab", JSON.stringify(await tabTo(page, /^\d+$/)));
await key(page, "ArrowRight", 8);
await F(page, "s2 picked");
await snap(page, W, "s2-picked");
L("tab Back/Next", JSON.stringify(await tabTo(page, /Back/)));
await F(page, "at Back");
await key(page, "Enter");
await page.waitForTimeout(500);
await F(page, "after Back (step1)");
await snap(page, W, "s1-back");
L(
  "s1 value preserved?",
  await page.evaluate(() =>
    [...document.querySelectorAll("input:checked")].map(
      (i) => i.closest("label")?.innerText || i.value,
    ),
  ),
);
L("tab", JSON.stringify(await tabTo(page, /Next/)));
await key(page, "Enter");
await page.waitForTimeout(500);
await F(page, "step2 again");
L(
  "s2 preserved?",
  await page.evaluate(() =>
    [...document.querySelectorAll("input:checked")].map((i) => i.value),
  ),
);
L("tab", JSON.stringify(await tabTo(page, /Next/)));
await key(page, "Enter");
await page.waitForTimeout(500);
await F(page, "after Next (step3)");
await snap(page, W, "s3-idle");
// step 3 checkboxes
L("tab", JSON.stringify(await tabTo(page, /Dashboard|Reports|Exports|API/)));
await key(page, "Space");
await F(page, "dashboard toggled");
await key(page, "Tab");
await key(page, "Tab");
await key(page, "Space");
await F(page, "exports toggled");
await snap(page, W, "s3-picked");
L("tab", JSON.stringify(await tabTo(page, /Next/)));
await key(page, "Enter");
await page.waitForTimeout(500);
await F(page, "after Next (step4)");
await snap(page, W, "s4-idle");
L("tab", JSON.stringify(await tabTo(page, /Bug|Idea|Other/)));
await key(page, "ArrowRight");
await page.waitForTimeout(300);
await F(page, "s4 picked");
await key(page, "Tab");
await F(page, "tab after pick");
await type(page, "survey note");
await snap(page, W, "s4-note");
L("tab", JSON.stringify(await tabTo(page, /Finish|Send|Submit/)));
await F(page, "at Finish");
await ringDiff(page, W, "finish");
await key(page, "Enter");
await page.waitForTimeout(300);
await snap(page, W, "s5-sending");
await page.waitForTimeout(2200);
await snap(page, W, "s6-sent");
await F(page, "after sent");
const srv = await server();
L("server", JSON.stringify(srv.log.at(-1))?.slice(0, 600));
L("live", JSON.stringify(await liveLog(page)));
L("events", JSON.stringify(page.__events));
await ctx.close();
// error + retry, plus skipping optional step
await setFail(true);
{
  const { ctx, page } = await open(br, W);
  await tabTo(page, /Awful/);
  await key(page, "ArrowRight", 2);
  await tabTo(page, /Next/);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await tabTo(page, /^\d+$/);
  await key(page, "ArrowRight", 7);
  await tabTo(page, /Next/);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await tabTo(page, /Dashboard|Reports|Exports|API/);
  await key(page, "Space");
  await tabTo(page, /Next/);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await snap(page, W, "e4-optional-step");
  const r = await tabTo(page, /Finish|Send|Submit|Skip/);
  L("optional step controls", JSON.stringify(r));
  await F(page, "at finish/skip");
  await key(page, "Enter");
  await page.waitForTimeout(2300);
  await F(page, "after error");
  await snap(page, W, "e5-error");
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W, "e6-retry-sending");
  await page.waitForTimeout(2200);
  await snap(page, W, "e7-retry-sent");
  await F(page, "after retry sent");
  L("server", JSON.stringify((await server()).log.at(-1))?.slice(0, 500));
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
finish(W);
await br.close();
