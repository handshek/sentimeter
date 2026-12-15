// Usage: node dom.mjs <widget> <css selector> [--keys "Tab,Enter"] — print outerHTML (trimmed) of selector
import { browser, open, key } from "./lib.mjs";
const [, , name, sel, ...rest] = process.argv;
const br = await browser();
const { ctx, page } = await open(br, name);
const ks = rest[0] === "--keys" ? rest[1].split(",") : [];
for (const k of ks) {
  await key(page, k);
  await page.waitForTimeout(300);
}
console.log(
  await page.evaluate(
    (s) =>
      [...document.querySelectorAll(s)]
        .map((e) => e.outerHTML.replace(/ class="[^"]*"/g, "").slice(0, 900))
        .join("\n---\n"),
    sel,
  ),
);
await ctx.close();
await br.close();
