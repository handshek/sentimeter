// Usage: node browse.mjs <url> <outDir> <label>
// Drives the harness's own headless Chrome over CDP (the run's CDP port): loads the demo page, checks each demo section
// renders, picks and submits the feedback/survey/pattern, and records console/page errors. Writes <outDir>/<label>.json and screenshots.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const [url, outDir, label] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.connectOverCDP(VI.cdp);
const context = await browser.newContext({
  viewport: { width: 420, height: 900 },
});
const page = await context.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning")
    errors.push(`[console.${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`);
});
const res = { label, url, sections: {}, errors };
const nav = await page
  .goto(url, { waitUntil: "networkidle", timeout: 30000 })
  .catch((e) => {
    res.gotoError = e.message;
    return null;
  });
res.httpStatus = nav?.status() ?? null;
res.bodyText = (
  await page
    .locator("body")
    .innerText()
    .catch(() => "")
).slice(0, 500);
const submitted = () =>
  page.evaluate(() => (window.__submitted ?? []).length).catch(() => -1);
const firstSubmission = () =>
  page
    .evaluate(() =>
      JSON.stringify((window.__submitted ?? [])[0] ?? null)?.slice(0, 300),
    )
    .catch(() => null);
const pickFirst = async (sec) => {
  const p = sec
    .locator(
      "button[aria-label], [role=radio], [role=checkbox], label[data-slot=feedback-option], label[data-slot=feedback-choice], label:has(input)",
    )
    .filter({ visible: true })
    .first();
  if (await p.count()) {
    await p
      .click({ timeout: 3000 })
      .catch((e) => res.steps.push(`pick failed: ${e.message.split("\n")[0]}`));
    return true;
  }
  return false;
};
res.steps = [];
for (const key of ["feedback", "survey", "pattern"]) {
  const sec = page.locator(`[data-demo="${key}"]`);
  const s = { present: (await sec.count()) > 0 };
  res.sections[key] = s;
  if (!s.present) continue;
  s.visible = await sec.first().isVisible();
  s.html = (await sec.first().evaluate((el) => el.outerHTML)).length;
  const before = await submitted();
  if (key === "survey") {
    // Footer primary button is [data-slot=survey-next]: "Next" on earlier steps, "Finish" on the last one.
    // Pick only unchecked visible options so a checked answer is never toggled back off.
    for (let i = 0; i < 10; i++) {
      const primary = sec.locator("[data-slot=survey-next]");
      const label = ((await primary.innerText().catch(() => "")) || "").trim();
      if (await primary.isEnabled().catch(() => false)) {
        await primary
          .click({ timeout: 3000 })
          .catch((e) =>
            res.steps.push(
              `survey primary click failed: ${e.message.split("\n")[0]}`,
            ),
          );
        if (/finish/i.test(label)) break;
        await page.waitForTimeout(400);
        continue;
      }
      const opt = sec
        .locator(
          "label[data-slot=feedback-option][data-checked=false], label[data-slot=feedback-choice][data-checked=false]",
        )
        .filter({ visible: true })
        .first();
      if (await opt.count()) await opt.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
  } else {
    await pickFirst(sec);
    await page.waitForTimeout(250);
    await sec
      .first()
      .screenshot({ path: path.join(outDir, `${label}-${key}-picked.png`) })
      .catch(() => {});
    const send = sec.getByRole("button", { name: /^send$/i });
    if (await send.count())
      await send
        .first()
        .click({ timeout: 3000 })
        .catch((e) =>
          res.steps.push(`send click failed: ${e.message.split("\n")[0]}`),
        );
  }
  await page.waitForTimeout(700);
  s.submitCount = (await submitted()) - before;
  s.thanksVisible = (await sec.getByText(/thank/i).count()) > 0;
  s.firstSubmission = await firstSubmission();
  const errs = await sec
    .getByRole("alert")
    .allInnerTexts()
    .catch(() => []);
  s.alerts = errs;
  s.submitted = s.submitCount > 0;
  await sec
    .first()
    .screenshot({ path: path.join(outDir, `${label}-${key}.png`) })
    .catch(() => {});
  fs.writeFileSync(
    path.join(outDir, `${label}-${key}.html`),
    await sec
      .first()
      .evaluate((el) => el.outerHTML)
      .catch(() => ""),
  );
}
await page
  .screenshot({ path: path.join(outDir, `${label}-page.png`), fullPage: true })
  .catch(() => {});
res.summary = Object.entries(res.sections)
  .map(
    ([k, s]) =>
      `${k}:${s.present ? (s.submitted ? "SUBMIT-OK" : "no-submit") : "absent"}`,
  )
  .join(" ");
res.errorCount = errors.length;
fs.writeFileSync(
  path.join(outDir, `${label}.json`),
  JSON.stringify(res, null, 2),
);
console.log(
  `${label}: ${res.summary} | errors=${errors.length} | http=${res.httpStatus}${res.gotoError ? " | goto=" + res.gotoError : ""}`,
);
await page.close();
await context.close();
process.exit(0);
