// Usage: node motion.mjs — under prefers-reduced-motion: reduce, dump keyframes of enter animations on dialog/popover/note/thanks
import { browser, open, key, tabTo, L } from "./lib.mjs";
const br = await browser();
for (const [w, trig] of [
  ["report", /Report a problem/],
  ["floating", /^Feedback$/],
]) {
  const { ctx, page } = await open(br, w, { reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.__kf = [];
    const tick = () => {
      for (const a of document.getAnimations()) {
        if (a.constructor.name !== "CSSAnimation") continue;
        const t = a.effect.target;
        const k = JSON.stringify([
          t.getAttribute("data-slot"),
          a.animationName,
          a.effect.getKeyframes().map((f) => ({
            o: f.offset,
            op: f.opacity,
            tr: f.transform,
            sc: f.scale,
            tl: f.translate,
            fl: f.filter,
          })),
        ]);
        if (!window.__kf.includes(k)) window.__kf.push(k);
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  await tabTo(page, trig);
  await key(page, "Enter");
  await page.waitForTimeout(500);
  await key(page, "Tab");
  await key(page, "ArrowRight");
  await page.waitForTimeout(400);
  for (const k of await page.evaluate(() => window.__kf)) L(w, k.slice(0, 400));
  await ctx.close();
}
await br.close();
