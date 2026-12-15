// Usage: node shot-report.mjs  -> opens evidence/report.html over file:// and screenshots grid + a lightbox (proves it works with no server)
import { chromium, axePath } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import path from "node:path";
const f = path.join(VI.evidence, "report.html");
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = await b.newContext({ viewport: { width: 1500, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("requestfailed", (r) => errs.push("failed " + r.url().slice(-60)));
await p.goto("file://" + f);
await p.waitForTimeout(2500);
await p.screenshot({ path: path.join(VI.dir, "scratch/report-grid.png") });
const nCells = await p.locator("td.cell").count();
if (!nCells) {
  console.log("report has no cells; capture something first");
  process.exit(1);
}
await p
  .locator("td.cell")
  .nth(Math.min(7, nCells - 1))
  .click();
await p.waitForTimeout(800);
await p.screenshot({ path: path.join(VI.dir, "scratch/report-lightbox.png") });
console.log(
  "errors:",
  errs.slice(0, 5),
  "cells:",
  await p.locator("td.cell").count(),
  "imgs loaded:",
  await p.evaluate(
    () =>
      [...document.images].filter((i) => i.complete && i.naturalWidth > 0)
        .length,
  ),
  "/",
  await p.evaluate(() => document.images.length),
);
await ctx.close();
await b.close();
