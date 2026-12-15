// Usage: node floating-installed.mjs — floating button exactly as installed from the registry: nested button DOM, tab stops, popover position, console errors
import { browser, open, key, snap, focusInfo, tabOrder, L } from "./lib.mjs";
import fs from "node:fs";
const W = "floating-installed";
const br = await browser();
const { ctx, page } = await open(br, "floating");
L(
  "trigger DOM",
  await page.evaluate(() => {
    const t = document.querySelector("[data-slot=popover-trigger]");
    return {
      outerTag: t.tagName,
      innerTags: [...t.children].map((c) => c.tagName),
      nestedButtons: t.querySelectorAll("button").length,
      outerRect: JSON.stringify(t.getBoundingClientRect()),
      innerRect: t.querySelector("button")
        ? JSON.stringify(t.querySelector("button").getBoundingClientRect())
        : "none (the trigger is the only button)",
    };
  }),
);
const seq = await tabOrder(page, 4);
for (const f of seq)
  L(
    "tab stop",
    f.lost
      ? "<body>"
      : `${f.tag} "${f.name}" ${f.rect.w}x${f.rect.h}${f.hidden ? " HIDDEN/zero-size" : ""}`,
  );
await page.evaluate(() => document.activeElement?.blur());
await page.keyboard.press("Tab");
await page.keyboard.press("Tab"); // skip link, then the first trigger stop
await snap(page, W, "01-focus-on-first-trigger-stop");
await key(page, "Enter");
await page.waitForTimeout(700);
L(
  "popover rect",
  await page.evaluate(() =>
    JSON.stringify(
      document
        .querySelector("[data-slot=popover-content]")
        ?.getBoundingClientRect(),
    ),
  ),
  "viewport",
  await page.evaluate(() => `${innerWidth}x${innerHeight}`),
);
await snap(page, W, "02-open");
L("events", JSON.stringify(page.__events));
fs.writeFileSync(
  `${process.env.VI_EVID}/floating-installed/dom.txt`,
  await page.evaluate(() =>
    document
      .querySelector("[data-slot=popover-trigger]")
      .outerHTML.replace(/<svg.*?<\/svg>/g, "<svg/>"),
  ),
);
await ctx.close();
await br.close();
