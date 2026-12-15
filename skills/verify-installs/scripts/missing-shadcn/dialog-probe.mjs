// Usage: node dialog-probe.mjs <url> <outJson>  -- opens "Report a problem" and "Cancel plan" triggers, reports dialog
// visibility, picks a reason, fills the required note, submits the report, closes with Escape, and collects console warnings/errors.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const [url, out] = process.argv.slice(2);
const browser = await chromium.connectOverCDP(VI.cdp);
const context = await browser.newContext({
  viewport: { width: 420, height: 900 },
});
const page = await context.newPage();
const logs = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type()))
    logs.push(`[${m.type()}] ${m.text().slice(0, 300)}`);
});
page.on("pageerror", (e) =>
  logs.push(`[pageerror] ${e.message.slice(0, 300)}`),
);
const res = { url, steps: [] };
await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
const dlg = () => page.locator("[role=dialog]").filter({ visible: true });
for (const [key, trigger] of [
  ["report-problem", "Report a problem"],
  ["cancel-flow", "Cancel plan"],
]) {
  const t = page
    .locator(`[data-demo="${key}"]`)
    .getByRole("button", { name: trigger });
  res.steps.push({ key, triggerFound: await t.count() });
  await t
    .first()
    .click({ timeout: 4000 })
    .catch((e) =>
      res.steps.push(`${key} open click failed: ${e.message.split("\n")[0]}`),
    );
  await page.waitForTimeout(500);
  res.steps.push({ key, dialogsVisibleAfterOpen: await dlg().count() });
  if (key === "report-problem") {
    await dlg()
      .locator("label[data-slot=feedback-choice]")
      .filter({ visible: true })
      .first()
      .click({ timeout: 4000 })
      .catch((e) => res.steps.push(`pick failed: ${e.message.split("\n")[0]}`));
    await page.waitForTimeout(300);
    await dlg()
      .locator("textarea")
      .first()
      .fill("The export button does nothing", { timeout: 4000 })
      .catch((e) =>
        res.steps.push(`note fill failed: ${e.message.split("\n")[0]}`),
      );
    await page.waitForTimeout(200);
    await dlg()
      .locator("[data-slot=feedback-send]")
      .click({ timeout: 4000 })
      .catch((e) => res.steps.push(`send failed: ${e.message.split("\n")[0]}`));
    await page.waitForTimeout(700);
    res.steps.push({
      key,
      submitted: await page.evaluate(() => (window.__submitted ?? []).length),
      thanksVisible: await dlg().getByText(/thank/i).count(),
    });
    if (await dlg().count()) await page.keyboard.press("Escape");
  } else {
    await page.keyboard.press("Escape");
  }
  await page.waitForTimeout(600);
  res.steps.push({ key, dialogsVisibleAfterEscape: await dlg().count() });
}
res.logs = logs;
fs.writeFileSync(out, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res.steps));
console.log(`logs: ${logs.length}`);
logs.slice(0, 8).forEach((l) => console.log("  " + l));
await page.close();
await context.close();
process.exit(0);
