// Usage: node hitbox.mjs <widget> [w=288] — measure real hit area (elementFromPoint, incl. ::after) of every control; flags <44px
import { browser, open, key, type } from "./lib.mjs";
import fs from "node:fs";
const name = process.argv[2];
const w = process.argv[3];
const br = await browser();
const { ctx, page } = await open(br, name, {
  path: `/w/${name}${w ? "?w=" + w : ""}`,
});
await page.waitForTimeout(300);
const measure = () =>
  page.evaluate(() => {
    const ctrls = [
      ...document.querySelectorAll(
        "#main button, #main [role=button], #main input, #main textarea, #main a, #main label, [role=dialog] button, [role=dialog] input, [role=dialog] label, [role=dialog] textarea",
      ),
    ].filter((e) => {
      const r = e.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        !(e.tagName === "LABEL" && !e.querySelector("input"))
      );
    });
    const seen = new Set();
    const out = [];
    for (const e of ctrls) {
      const host =
        e.tagName === "INPUT" && (e.type === "radio" || e.type === "checkbox")
          ? (e.closest("label") ?? e)
          : e;
      if (seen.has(host)) continue;
      seen.add(host);
      const r = host.getBoundingClientRect();
      const cx = r.x + r.width / 2,
        cy = r.y + r.height / 2;
      const hits = (x, y) => {
        const t = document.elementFromPoint(x, y);
        return t && (host.contains(t) || (t.contains(host) && t === host));
      };
      let up = 0,
        down = 0,
        left = 0,
        right = 0;
      while (up < 30 && hits(cx, r.y - up - 1)) up++;
      while (down < 30 && hits(cx, r.bottom + down)) down++;
      while (left < 30 && hits(r.x - left - 1, cy)) left++;
      while (right < 30 && hits(r.right + right, cy)) right++;
      const name =
        host.getAttribute("aria-label") ||
        host.innerText?.trim().slice(0, 30) ||
        host.querySelector("input")?.getAttribute("aria-label") ||
        host.getAttribute("placeholder") ||
        "";
      out.push({
        el:
          host.tagName.toLowerCase() +
          (host.getAttribute("data-slot")
            ? `[${host.getAttribute("data-slot")}]`
            : ""),
        name,
        box: `${Math.round(r.width)}x${Math.round(r.height)}`,
        hit: `${Math.round(r.width + left + right)}x${Math.round(r.height + up + down)}`,
        hitW: Math.round(r.width + left + right),
        hitH: Math.round(r.height + up + down),
      });
    }
    return out;
  });
const res = { idle: await measure() };
await key(page, "Tab", 2);
await key(page, "ArrowRight");
await key(page, "ArrowLeft");
await page.waitForTimeout(500);
res.picked = await measure();
fs.mkdirSync(process.env.VI_EVID + "/" + name, { recursive: true });
fs.writeFileSync(
  `${process.env.VI_EVID}/${name}/hitbox${w ? "-" + w : ""}.json`,
  JSON.stringify(res, null, 1),
);
for (const [s, rows] of Object.entries(res))
  for (const r of rows)
    console.log(
      s.padEnd(7),
      r.el.padEnd(28),
      r.name.padEnd(24),
      "box",
      r.box.padEnd(8),
      "hit",
      r.hit.padEnd(8),
      r.hitH < 44 || r.hitW < 44 ? "<44" : "ok",
    );
await ctx.close();
await br.close();
