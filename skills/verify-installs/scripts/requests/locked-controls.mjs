import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = await b.newContext();
const page = await ctx.newPage();
await fetch(`http://127.0.0.1:${VI.port(2)}/api/control`, {
  method: "POST",
  body: JSON.stringify({ mode: "slow" }),
});
await page.goto(`http://127.0.0.1:${VI.port(3)}/?w=emoji`);
await page.waitForTimeout(500);
await page
  .locator("label", { has: page.getByRole("radio", { name: "Bad" }) })
  .click();
await page.getByRole("textbox").fill("hello");
await page.getByRole("button", { name: "Send" }).click();
await page.waitForTimeout(400);
console.log(
  await page.locator("#widget-root").evaluate((el) =>
    [...el.querySelectorAll("input,textarea,button")].map((c) => ({
      tag: c.tagName,
      label: c.getAttribute("aria-label") || c.textContent.trim().slice(0, 15),
      disabled: c.disabled,
      ariaDisabled: c.getAttribute("aria-disabled"),
      readOnly: c.readOnly,
      ariaReadonly: c.getAttribute("aria-readonly"),
      pe: getComputedStyle(c).pointerEvents,
    })),
  ),
);
// try to change pick and type during sending
await page
  .locator("label", { has: page.getByRole("radio", { name: "Great" }) })
  .click({ force: true })
  .catch((e) => console.log("click blocked", e.message.slice(0, 80)));
await page
  .getByRole("textbox")
  .pressSequentially("XYZ")
  .catch(() => {});
console.log(
  "after interaction: checked=",
  await page.locator("input:checked").getAttribute("aria-label"),
  "note=",
  await page.getByRole("textbox").inputValue(),
);
await page.waitForTimeout(3500);
console.log(
  JSON.stringify(
    (await (await fetch(`http://127.0.0.1:${VI.port(2)}/api/log`)).json()).map(
      (l) => l.body,
    ),
  ),
);
await fetch(`http://127.0.0.1:${VI.port(2)}/api/control`, {
  method: "POST",
  body: JSON.stringify({ mode: "ok" }),
});
await ctx.close();
await b.close();
