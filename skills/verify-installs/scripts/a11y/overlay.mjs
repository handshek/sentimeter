// Usage: node overlay.mjs <floating|report|cancel> — key-only open/close, focus trap, focus return, flow, error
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
const W = process.argv[2];
const VW = process.env.VW;
const OPTS = VW ? { viewport: { width: +VW, height: 844 } } : {};
const keep = process.argv[3] === "keep"; // cancel: exercise "Keep my plan"
const cfg = {
  floating: {
    trigger: /Feedback/,
    bug: /Bug|Idea|Other/,
    send: /Send/,
    dialog:
      "[role=dialog],[data-slot=popover-content],[data-slot=sheet-content]",
  },
  report: { trigger: /Report a problem/, send: /Send/ },
  cancel: { trigger: /^Cancel plan$/, send: /Cancel plan/ },
}[W];
const br = await browser();
await setFail(false);
await clearLog();
const inDialog = (page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    const d = document.querySelector(
      "[role=dialog],[data-slot=popover-content],[data-slot=sheet-content],[data-slot=dialog-content]",
    );
    return {
      activeInDialog: !!(d && d.contains(a)),
      dialog: d
        ? {
            role: d.getAttribute("role"),
            label:
              d.getAttribute("aria-label") || d.getAttribute("aria-labelledby"),
            modal: d.getAttribute("aria-modal"),
            slot: d.getAttribute("data-slot"),
          }
        : null,
    };
  });
const trapCheck = async (page, n = 14) => {
  const out = [];
  let escaped = 0;
  for (let i = 0; i < n; i++) {
    await key(page, "Tab");
    const f = await focusInfo(page);
    const d = await inDialog(page);
    if (!d.activeInDialog) escaped++;
    out.push(f.lost ? "<body>" : f.name || f.tag);
  }
  return { out, escaped };
};
const trapBack = async (page, n = 14) => {
  let escaped = 0;
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Shift+Tab");
    await page.waitForTimeout(40);
    if (!(await inDialog(page)).activeInDialog) escaped++;
  }
  return escaped;
};
const { ctx, page } = await open(br, W, OPTS);
await snap(page, W + (VW ? "-sheet" : ""), "01-closed");
L("tab to trigger", JSON.stringify(await tabTo(page, cfg.trigger)));
const trig = await F(page, "trigger");
await ringDiff(page, W, "trigger");
await page.evaluate(() => {
  const a = document.activeElement;
  a.setAttribute("data-trig", "1");
});
await key(page, "Enter");
await page.waitForTimeout(700);
await F(page, "after Enter (open)");
L("dialog", JSON.stringify(await inDialog(page)));
await snap(page, W + (VW ? "-sheet" : ""), "02-open");
L("live", JSON.stringify(await liveLog(page)));
const trap = await trapCheck(page);
L("forward tab cycle", JSON.stringify(trap));
L("shift-tab escapes", await trapBack(page));
// Escape closes, focus returns
await key(page, "Escape");
await page.waitForTimeout(700);
const ret = await focusInfo(page);
L(
  "after Escape",
  JSON.stringify({
    name: ret.name,
    lost: ret.lost,
    isTrigger: await page.evaluate(
      () => document.activeElement?.getAttribute("data-trig") === "1",
    ),
  }),
);
await snap(page, W + (VW ? "-sheet" : ""), "03-after-escape");
// reopen with Space
await key(page, "Space");
await page.waitForTimeout(700);
await F(page, "reopen with Space");
await snap(page, W + (VW ? "-sheet" : ""), "04-reopened");
// flow
if (true) {
  for (let i = 0; i < 6; i++) {
    const f = await focusInfo(page);
    if (f.type === "radio") break;
    await key(page, "Tab");
  }
  await F(page, "first kind");
  await key(page, "ArrowRight", 2);
  await page.waitForTimeout(500);
  await F(page, "picked");
  await snap(page, W + (VW ? "-sheet" : ""), "05-picked");
  await key(page, "Tab");
  await F(page, "tab after pick");
  await type(page, "dialog note");
  await snap(page, W + (VW ? "-sheet" : ""), "06-note");
  L("tab", JSON.stringify(await tabTo(page, cfg.send)));
  await F(page, "at Send");
  await ringDiff(page, W, "send");
  await key(page, "Enter");
  await page.waitForTimeout(400);
  await snap(page, W + (VW ? "-sheet" : ""), "07-sending");
  await page.waitForTimeout(W === "cancel" ? 3600 : 2000);
  await snap(page, W + (VW ? "-sheet" : ""), "08-sent");
  await F(page, "thanks");
  L("live", JSON.stringify(await liveLog(page)));
  await page.waitForTimeout(2600);
  const f2 = await focusInfo(page);
  L(
    "after auto-close",
    JSON.stringify({
      name: f2.name,
      lost: f2.lost,
      isTrigger: await page.evaluate(
        () => document.activeElement?.getAttribute("data-trig") === "1",
      ),
    }),
  );
  await snap(page, W + (VW ? "-sheet" : ""), "09-after-autoclose");
  L("server", JSON.stringify((await server()).log.at(-1)));
}
L("events", JSON.stringify(page.__events));
await ctx.close();
const pick = async (page) => {
  for (let i = 0; i < 6; i++) {
    const f = await focusInfo(page);
    if (f.type === "radio") break;
    await key(page, "Tab");
  }
  await key(page, "ArrowRight", 2);
  await key(page, "Tab");
  await type(page, "err note");
};
const trigFocus = (page) =>
  page.evaluate(
    () => document.activeElement?.getAttribute("data-trig") === "1",
  );
// ---- dismiss paths: Cancel / Keep my plan button, Escape mid-draft, focus return
{
  const { ctx, page } = await open(br, W, OPTS);
  await tabTo(page, cfg.trigger);
  await page.evaluate(() =>
    document.activeElement.setAttribute("data-trig", "1"),
  );
  await key(page, "Enter");
  await page.waitForTimeout(600);
  await pick(page);
  await key(page, "Escape");
  await page.waitForTimeout(600);
  L(
    "Escape mid-draft: focus on trigger?",
    await trigFocus(page),
    JSON.stringify((await focusInfo(page)).name),
  );
  await key(page, "Enter");
  await page.waitForTimeout(600);
  const ff = await F(page, "reopen after draft discard");
  L(
    "draft kept after reopen?",
    await page.evaluate(
      () =>
        [...document.querySelectorAll("input:checked")].length +
        " checked; note=" +
        (document.querySelector("textarea")?.value ?? "none"),
    ),
  );
  const r = await tabTo(page, /^(Cancel|Keep my plan)$/);
  L("tab to dismiss btn", JSON.stringify(r));
  await F(page, "at dismiss");
  await key(page, "Enter");
  await page.waitForTimeout(700);
  L(
    "after dismiss: focus on trigger?",
    await trigFocus(page),
    JSON.stringify((await focusInfo(page)).name),
  );
  await snap(page, W + (VW ? "-sheet" : ""), "10-after-dismiss-btn");
  await ctx.close();
}
// ---- error + retry
await setFail(true);
{
  const { ctx, page } = await open(br, W, OPTS);
  await tabTo(page, cfg.trigger);
  await page.evaluate(() =>
    document.activeElement.setAttribute("data-trig", "1"),
  );
  await key(page, "Enter");
  await page.waitForTimeout(600);
  await pick(page);
  await tabTo(page, cfg.send);
  await key(page, "Enter");
  await page.waitForTimeout(W === "cancel" ? 2300 : 2300);
  await F(page, "after error");
  await snap(page, W + (VW ? "-sheet" : ""), "11-error");
  L("live", JSON.stringify(await liveLog(page)));
  const inD = await inDialog(page);
  L("still open + focus inside", JSON.stringify(inD));
  await setFail(false);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await snap(page, W + (VW ? "-sheet" : ""), "12-retry-sending");
  await page.waitForTimeout(W === "cancel" ? 4500 : 3000);
  L(
    "after retry+autoclose: focus on trigger?",
    await trigFocus(page),
    JSON.stringify((await focusInfo(page)).name),
  );
  await snap(page, W + (VW ? "-sheet" : ""), "13-after-retry-close");
  L("events", JSON.stringify(page.__events));
  await ctx.close();
}
await setFail(false);
finish(W);
await br.close();
