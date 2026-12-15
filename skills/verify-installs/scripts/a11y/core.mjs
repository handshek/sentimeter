// Usage: node core.mjs <emoji|emoji-inline|thumbs|stars|nps|helpful|after-task|response|feedback-form> — key-only happy/cancel/error/retry flows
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
  tabOrder,
} from "./lib.mjs";
import fs from "node:fs";
const name = process.argv[2];
const br = await browser();
const log = (...a) => console.log("##", ...a);
const fi = async (page, tag) => {
  const f = await focusInfo(page);
  log(
    tag,
    JSON.stringify({
      tag: f.tag,
      name: f.name,
      checked: f.checked,
      w: f.rect?.w,
      h: f.rect?.h,
      lost: f.lost,
      hidden: f.hidden,
      fv: f.focusVisible,
    }),
  );
  return f;
};

await setFail(false);
await clearLog();
// ---------- happy path
{
  const { ctx, page } = await open(br, name);
  await snap(page, name, "01-idle");
  await key(page, "Tab");
  await key(page, "Tab"); // skip link, then first control
  await fi(page, "first-focus");
  log("ringDiff first control", await ringDiff(page, name, "first"));
  await key(page, "Tab", 0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab"); // re-focus after blur
  await snap(page, name, "02-focus-first");
  await key(page, "ArrowRight", 2);
  await fi(page, "after ArrowRight x2");
  await snap(page, name, "03-picked");
  // Home/End on group
  await key(page, "End");
  await fi(page, "End");
  await key(page, "Home");
  await fi(page, "Home");
  await key(page, "ArrowRight", 3);
  await key(page, "Tab");
  const nf = await fi(page, "Tab after pick");
  await snap(page, name, "04-after-tab-note");
  if (nf.tag === "textarea") {
    await type(page, "Keyboard only note");
    await snap(page, name, "05-note-typed");
    await key(page, "Tab");
    await fi(page, "Tab from note");
  }
  await snap(page, name, "06-pre-send");
  // find Send via tab until a button named Send/Retry
  for (let i = 0; i < 4; i++) {
    const f = await focusInfo(page);
    if (/send|submit|retry/i.test(f.name || "")) break;
    await key(page, "Tab");
  }
  log("ringDiff send", await ringDiff(page, name, "send"));
  await fi(page, "at send");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  await snap(page, name, "07-sending");
  await page.waitForTimeout(2200);
  await snap(page, name, "08-sent");
  await fi(page, "after sent");
  log("server", JSON.stringify((await server()).log.at(-1)));
  log("events", JSON.stringify(page.__events));
  await ctx.close();
}
// ---------- cancel path
{
  const { ctx, page } = await open(br, name);
  await key(page, "Tab", 2);
  await key(page, "ArrowRight", 1); // pick
  await key(page, "Tab");
  const tabs = [];
  for (let i = 0; i < 4; i++) {
    const f = await focusInfo(page);
    tabs.push(f.name || f.tag);
    if (/cancel/i.test(f.name || "")) break;
    await key(page, "Tab");
  }
  log("tab to cancel", tabs.join(" > "));
  const f = await focusInfo(page);
  if (/cancel/i.test(f.name || "")) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    await fi(page, "after cancel");
    await snap(page, name, "09-after-cancel");
  } else log("NO CANCEL REACHED");
  await ctx.close();
}
// ---------- error + retry
{
  await setFail(true);
  const { ctx, page } = await open(br, name);
  await key(page, "Tab", 2);
  await key(page, "ArrowRight", 1);
  await key(page, "Tab");
  const f0 = await focusInfo(page);
  if (f0.tag === "textarea") {
    await type(page, "will fail");
    await key(page, "Tab");
  }
  for (let i = 0; i < 4; i++) {
    const f = await focusInfo(page);
    if (/send|submit/i.test(f.name || "")) break;
    await key(page, "Tab");
  }
  await page.keyboard.press("Space");
  await page.waitForTimeout(2300);
  await fi(page, "after error");
  await snap(page, name, "10-error");
  await setFail(false);
  await page.keyboard.press("Enter"); // focus should be on Retry
  await page.waitForTimeout(400);
  await snap(page, name, "11-retry-sending");
  await page.waitForTimeout(2200);
  await snap(page, name, "12-retry-sent");
  log("events", JSON.stringify(page.__events));
  await ctx.close();
}
fs.writeFileSync(
  `${process.env.VI_EVID}/${name}/summary.json`,
  JSON.stringify(globalThis.__sums, null, 1),
);
await br.close();
