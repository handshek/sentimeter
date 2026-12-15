// Usage: node forced.mjs <widget> — forced-colors: ring + checked indicator on choice labels (computed style + pixel diff)
import { browser, open, key, focusInfo, ringDiff, tabTo, L } from "./lib.mjs";
const w = process.argv[2] ?? "emoji";
const br = await browser();
const { ctx, page } = await open(br, w, { forcedColors: "active" });
const lab = () =>
  page.evaluate(() => {
    const a = document.activeElement;
    const l = a.closest("label");
    const cs = getComputedStyle(l);
    return {
      forcedColors: matchMedia("(forced-colors: active)").matches,
      boxShadow: cs.boxShadow.slice(0, 80),
      outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
      bg: cs.backgroundColor,
      checked: a.checked,
    };
  });
await tabTo(page, /./);
await tabTo(page, /Awful|Yes|1 star|^0$|Bug|Broken/);
L(
  "unchecked focused",
  JSON.stringify(await lab()),
  "ringDiff",
  await ringDiff(page, w, "forced-unchecked"),
);
await key(page, "ArrowRight");
L(
  "checked focused",
  JSON.stringify(await lab()),
  "ringDiff",
  await ringDiff(page, w, "forced-checked"),
);
await key(page, "Tab");
await key(page, "Shift+Tab");
// compare checked vs unchecked appearance when focus is elsewhere
await page.evaluate(() => document.activeElement.blur());
const px = await page.evaluate(() =>
  [...document.querySelectorAll("label")]
    .filter((l) => l.querySelector("input[type=radio]"))
    .map((l) => ({
      name: l.innerText || l.querySelector("input").getAttribute("aria-label"),
      checked: l.querySelector("input").checked,
      bg: getComputedStyle(l).backgroundColor,
      color: getComputedStyle(l).color,
      outline: getComputedStyle(l).outlineStyle,
      svgOpacity: getComputedStyle(l.querySelector("svg, span") || l).opacity,
    })),
);
L("choices at rest (blurred)", JSON.stringify(px));
await page.screenshot({
  path: `${process.env.VI_EVID}/${w}/forced-checked-rest.png`,
});
await ctx.close();
await br.close();
