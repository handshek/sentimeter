// Usage: node requests/extras.mjs <vite|next> [filterRegex] — widget-specific scenarios beyond the generic matrix
// (response thumbs-up, survey skip/back/retry, selection quote rules, toast once-per-session, cancel-flow retry, error boundary)
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = VI.dir;
const app = process.argv[2];
const flt = new RegExp(process.argv[3] ?? ".", "i");
const CFG = {
  vite: {
    base: `http://127.0.0.1:${VI.port(3)}`,
    api: `http://127.0.0.1:${VI.port(2)}`,
  },
  next: {
    base: `http://127.0.0.1:${VI.port(1)}`,
    api: `http://127.0.0.1:${VI.port(4)}`,
  },
}[app];
const OUT = `${ROOT}/evidence/results/${app}-extras.jsonl`,
  SHOTS = `${ROOT}/evidence/shots/${app}`,
  LOGS = `${ROOT}/evidence/logs/${app}`;
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(LOGS, { recursive: true });
const api = async (p, body) =>
  (
    await fetch(
      CFG.api + p,
      body ? { method: "POST", body: JSON.stringify(body) } : {},
    )
  ).json();
const setMode = (mode) => api("/api/control", { mode });
const getLog = () => api("/api/log");
const resetLog = () => api("/api/log/reset", {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const radio = (page, name) =>
  page
    .locator("label", { has: page.getByRole("radio", { name, exact: true }) })
    .first();
const chip = (page, name) =>
  page
    .locator("label", {
      has: page.getByRole("checkbox", { name, exact: true }),
    })
    .first();
const SEND = /^(Send|Retry|Sending|Finish|Finishing|Cancel plan)$/;
const fb = (l) => l.filter((x) => x.url === "/api/feedback");
const done = (page, ms = 9000) =>
  page.waitForFunction(
    () =>
      [...document.querySelectorAll("[role=status]")].some((e) =>
        /Thanks|Got it|Sorry about|We.ll look|cancelled|thank/i.test(
          e.textContent || "",
        ),
      ),
    null,
    { timeout: ms },
  );
const alert = (page, ms = 9000) =>
  page
    .locator("[role=alert]")
    .filter({ hasText: /\S/ })
    .first()
    .waitFor({ state: "visible", timeout: ms });
let n = 0;
const go = async (page, q) => {
  await page.goto(`${CFG.base}/?${q}`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await sleep(300);
};

const T = {
  async "response-up happy"(st, { page }) {
    await go(page, "w=response");
    await radio(page, "Yes").click();
    await done(page);
    await st.shot("after");
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(f.length === 1, `1 request (got ${f.length})`);
    st.check(
      st.body &&
        st.body.helpful === true &&
        Array.isArray(st.body.reasons) &&
        st.body.reasons.length === 0 &&
        st.body.note === "",
      "payload {helpful:true, reasons:[], note:''}",
    );
  },
  async "response-up http500 retry"(st, { page }) {
    await setMode("http500");
    await go(page, "w=response");
    await radio(page, "Yes").click();
    await alert(page).catch(() =>
      st.check(false, "no error shown for failed thumbs-up"),
    );
    await st.shot("error");
    st.errorText = await page
      .locator("[role=alert]")
      .first()
      .textContent()
      .catch(() => null);
    const retry = page.getByRole("button", { name: /Retry/ });
    st.check(
      (await retry.count()) > 0,
      "a Retry control is offered after failed thumbs-up",
    );
    await setMode("ok");
    if (await retry.count()) {
      await retry.first().click();
      await done(page).catch(() => st.check(false, "no thank-you after Retry"));
    }
    const f = fb(await getLog());
    st.check(
      f.length === 2 && JSON.stringify(f[0].body) === JSON.stringify(f[1].body),
      `2 identical requests (got ${f.length})`,
    );
  },
  async "response-up slow double-click"(st, { page }) {
    await setMode("slow");
    await go(page, "w=response");
    await radio(page, "Yes").dblclick();
    await sleep(500);
    await st.shot("sending");
    st.check(
      (await page.locator("[data-state=sending],[aria-busy=true]").count()) > 0,
      "sending state visible",
    );
    await sleep(3500);
    const f = fb(await getLog());
    st.check(
      f.length === 1,
      `double-clicking Yes sends once (got ${f.length})`,
    );
  },
  async "response-up slow flip to No mid-send"(st, { page }) {
    await setMode("slow");
    await go(page, "w=response");
    await radio(page, "Yes").click();
    await sleep(400);
    await radio(page, "No")
      .click({ force: true, timeout: 2000 })
      .catch(() => st.notes.push("No click blocked while sending"));
    await sleep(3500);
    const f = fb(await getLog());
    st.body = f.map((x) => x.body);
    st.check(
      f.length === 1,
      `only the thumbs-up request exists (got ${f.length})`,
    );
    st.check(
      (await page.locator("[role=status]").allTextContents())
        .join(" ")
        .match(/Thanks/),
      "ends on thank-you",
    );
  },
  async "response-down 500 retry keeps reasons"(st, { page }) {
    await setMode("http500");
    await go(page, "w=response");
    await radio(page, "No").click();
    await chip(page, "Unsafe").click();
    await chip(page, "Other").click();
    await page.getByRole("textbox").fill("note 500");
    await page.getByRole("button", { name: "Send" }).click();
    await alert(page);
    await st.shot("error");
    st.check(
      (await page.getByRole("checkbox", { name: "Unsafe" }).isChecked()) &&
        (await page.getByRole("checkbox", { name: "Other" }).isChecked()) &&
        !(await page.getByRole("checkbox", { name: "Too long" }).isChecked()),
      "reasons kept (Unsafe, Other checked) after failure",
    );
    st.check(
      (await page.getByRole("textbox").inputValue()) === "note 500",
      "note kept",
    );
    await setMode("ok");
    await page.getByRole("button", { name: "Retry" }).click();
    await done(page);
    const f = fb(await getLog());
    st.body = f.at(-1)?.body;
    st.check(
      f.length === 2 && JSON.stringify(f[0].body) === JSON.stringify(f[1].body),
      `2 identical requests (got ${f.length})`,
    );
  },
  async "response-down whitespace reasons only"(st, { page }) {
    await go(page, "w=response");
    await radio(page, "No").click();
    const send = page.getByRole("button", { name: "Send" });
    st.check(
      (await send.isDisabled()) ||
        (await send.getAttribute("aria-disabled")) === "true",
      "Send waits for a reason",
    );
    await chip(page, "Too long").click();
    await page.getByRole("textbox").fill("  \n ");
    await send.click();
    await done(page);
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(
      f.length === 1 &&
        st.body.note === "" &&
        st.body.reasons.join() === "Too long",
      "whitespace note trimmed to ''",
    );
  },
  async "survey skip optional → null"(st, { page }) {
    await go(page, "w=survey");
    await radio(page, "Great").click();
    await page.getByRole("button", { name: "Next" }).click();
    await radio(page, "10").click();
    await page.getByRole("button", { name: "Next" }).click();
    await chip(page, "Reports").click();
    await page.getByRole("button", { name: "Next" }).click();
    await st.shot("step4");
    await page
      .getByRole("button", { name: /Finish|Skip/ })
      .first()
      .click();
    await done(page);
    await st.shot("after");
    const log = await getLog();
    const f = fb(log);
    st.body = f[0]?.body;
    st.steps = log.filter((l) => l.url === "/api/step").map((l) => l.body);
    st.check(
      f.length === 1 &&
        st.body.answers.length === 4 &&
        st.body.answers[3] === null,
      `answers[3] is null (got ${JSON.stringify(st.body?.answers?.[3])})`,
    );
    st.check(
      st.steps.length === 4 && st.steps[3].answer === null,
      `onStep fired for skipped step with null (steps=${st.steps.length}, last=${JSON.stringify(st.steps.at(-1)?.answer)})`,
    );
  },
  async "survey 500 retry keeps answers"(st, { page }) {
    await setMode("http500");
    await go(page, "w=survey");
    await radio(page, "Okay").click();
    await page.getByRole("button", { name: "Next" }).click();
    await radio(page, "3").click();
    await page.getByRole("button", { name: "Next" }).click();
    await chip(page, "Exports").click();
    await chip(page, "API").click();
    await page.getByRole("button", { name: "Next" }).click();
    await radio(page, "Bug").click();
    await page.getByRole("textbox").fill("survey 500 note");
    await page.getByRole("button", { name: "Finish" }).click();
    await alert(page);
    await st.shot("error");
    await page
      .getByRole("button", { name: "Back" })
      .click()
      .catch(() => st.notes.push("Back unavailable after error"));
    await sleep(400);
    await st.shot("back-after-error");
    await page
      .getByRole("button", { name: "Next" })
      .click()
      .catch(() => {});
    await sleep(300);
    await setMode("ok");
    const btn = page.getByRole("button", { name: /Retry|Finish/ });
    st.notes.push(
      "button after back/next: " + (await btn.first().textContent()),
    );
    await btn.first().click();
    await done(page);
    const f = fb(await getLog());
    st.body = f.at(-1)?.body;
    st.check(
      f.length === 2 && JSON.stringify(f[0].body) === JSON.stringify(f[1].body),
      `2 identical requests (got ${f.length})`,
    );
    st.check(
      st.body.answers[3]?.note === "survey 500 note" &&
        st.body.answers[3]?.value === "bug",
      "last step answer + note preserved",
    );
  },
  async "survey back keeps answers & onStep counts"(st, { page }) {
    await go(page, "w=survey");
    await radio(page, "Good").click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await sleep(300);
    st.check(
      (await page.locator("input:checked").getAttribute("aria-label")) ===
        "Good",
      "Back shows step 1 still answered Good",
    );
    await radio(page, "Awful").click();
    await page.getByRole("button", { name: "Next" }).click();
    await radio(page, "0").click();
    await page.getByRole("button", { name: "Next" }).click();
    await chip(page, "Dashboard").click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Finish" }).click();
    await done(page);
    const log = await getLog();
    st.body = fb(log)[0]?.body;
    st.steps = log
      .filter((l) => l.url === "/api/step")
      .map((l) => [l.body.index, l.body.answer?.label ?? null]);
    st.check(
      st.body.answers[0].label === "Awful",
      "changed answer 'Awful' is what's saved (not the first 'Good')",
    );
    st.notes.push("onStep calls (index,label): " + JSON.stringify(st.steps));
  },
  async "selection report kind + cross-paragraph quote"(st, { page }) {
    await go(page, "w=selection");
    const a = await page.locator("#p1").boundingBox();
    const b = await page.locator("#p2").boundingBox();
    await page.mouse.move(a.x + 60, a.y + 10);
    await page.mouse.down();
    await page.mouse.move(b.x + 300, b.y + 30, { steps: 8 });
    await page.mouse.up();
    await sleep(400);
    await st.shot("selected");
    await page.getByRole("button", { name: "Report" }).click();
    await page.getByRole("textbox").fill("cross note");
    await page.getByRole("button", { name: "Send" }).click();
    await done(page);
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(f.length === 1 && st.body.kind === "report", "kind=report");
    st.check(
      st.body.quote.includes("completes locally") &&
        st.body.quote.includes("Resolve only"),
      "quote spans both paragraphs",
    );
    st.check(!/\s{2,}|\n/.test(st.body.quote), "whitespace collapsed");
  },
  async "selection long quote cut to 1000"(st, { page }) {
    await go(page, "w=selection");
    const bx = await page.locator("#p3").boundingBox();
    await page.mouse.move(bx.x + 2, bx.y + 4);
    await page.mouse.down();
    await page.mouse.move(bx.x + 300, Math.min(bx.y + bx.height - 20, 880), {
      steps: 10,
    });
    await page.mouse.up();
    await sleep(400);
    await st.shot("selected");
    await page.getByRole("button", { name: "Suggest edit" }).click();
    await page.getByRole("textbox").fill("long quote note");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(600);
    const f = fb(await getLog());
    st.body = f[0]?.body && {
      ...f[0].body,
      quote: `${f[0].body.quote.slice(0, 30)}…(${f[0].body.quote.length} chars)`,
    };
    st.check(
      f.length === 1 && f[0].body.quote.length <= 1000,
      `quote length ≤ 1000 (got ${f[0]?.body.quote.length})`,
    );
    st.check(
      f[0] && !/\s{2,}|\n/.test(f[0].body.quote),
      "whitespace collapsed (no double spaces/newlines)",
    );
    st.notes.push(
      "note empty when skipped: " + JSON.stringify(f[0]?.body.note),
    );
  },
  async "selection: triple-click the LAST paragraph shows the bar"(
    st,
    { page },
  ) {
    await go(page, "w=selection");
    await page.locator("#p3").click({ clickCount: 3 });
    await sleep(500);
    await st.shot("after-triple-click");
    const info = await page.evaluate(() => {
      const r = getSelection().getRangeAt(0);
      return {
        len: getSelection().toString().length,
        endContainer: r.endContainer.nodeName + "#" + (r.endContainer.id || ""),
      };
    });
    st.notes.push("selection after triple-click: " + JSON.stringify(info));
    st.check(
      (await page.getByRole("toolbar").count()) > 0,
      "bar appears after triple-clicking the last paragraph of the wrapped article (browser extends the selection into the next block, outside the wrapper)",
    );
  },
  async "cancel-flow: Keep my plan / Escape mid-send are guarded"(
    st,
    { page },
  ) {
    await setMode("slow500");
    await go(page, "w=cancel");
    await page.getByRole("button", { name: "Cancel plan" }).click();
    await radio(page, "Other").click();
    await page.getByRole("textbox").fill("guard test");
    const d = page.getByRole("dialog");
    await d.getByRole("button", { name: "Cancel plan" }).click();
    await sleep(500);
    await d
      .getByRole("button", { name: "Keep my plan" })
      .click({ timeout: 1500 })
      .catch(() => st.notes.push("Keep my plan click blocked"));
    await sleep(300);
    st.check(
      (await page.getByRole("dialog").count()) > 0,
      "Keep my plan does not close the dialog mid-send",
    );
    await page.keyboard.press("Escape");
    await sleep(300);
    st.check(
      (await page.getByRole("dialog").count()) > 0,
      "Escape does not close the dialog mid-send",
    );
    await st.shot("mid-send");
    await sleep(3500);
    st.check(
      (await page.locator("[role=alert]").count()) > 0,
      "error shown after the slow 500",
    );
    await st.shot("error");
  },
  async "report: overlay click mid-send"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=report");
    await page.getByRole("button", { name: "Report a problem" }).click();
    await radio(page, "Other").click();
    await page.getByRole("textbox").fill("overlay mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await page.mouse.click(30, 700);
    await sleep(400);
    st.check(
      (await page.getByRole("dialog").count()) > 0,
      "overlay click does not close the dialog while sending",
    );
    await st.shot("after-overlay-click");
    await sleep(3500);
    st.notes.push(
      "alert visible at end: " + (await page.locator("[role=alert]").count()),
    );
  },
  async "floating on a phone viewport (bottom sheet) happy + mid-send Escape"(
    st,
    { page },
  ) {
    await page.setViewportSize({ width: 390, height: 760 });
    await go(page, "w=floating");
    await page.getByRole("button", { name: "Feedback" }).last().click();
    await sleep(500);
    await st.shot("sheet-open");
    await radio(page, "Idea").click();
    await page.getByRole("textbox").fill("phone note");
    await page.getByRole("button", { name: "Send" }).click();
    await done(page);
    await st.shot("sheet-thanks");
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(
      f.length === 1 &&
        st.body.value === "idea" &&
        st.body.note === "phone note",
      "payload via sheet",
    );
    await sleep(2600);
    st.check(
      (await page.getByRole("dialog").count()) === 0,
      "sheet closes after thank-you",
    );
    await setMode("slow500");
    await page.getByRole("button", { name: "Feedback" }).last().click();
    await radio(page, "Bug").click();
    await page.getByRole("textbox").fill("sheet mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await page.keyboard.press("Escape");
    await sleep(400);
    st.check(
      (await page.getByRole("dialog").count()) > 0,
      "Escape does not close the sheet while sending",
    );
    await st.shot("after-escape");
  },
  async "selection 500 retry keeps quote"(st, { page }) {
    await setMode("http500");
    await go(page, "w=selection");
    await page.locator("#p2").click({ clickCount: 3 });
    await sleep(300);
    await page.getByRole("button", { name: "Suggest edit" }).click();
    await page.getByRole("textbox").fill("sel 500");
    await page.getByRole("button", { name: "Send" }).click();
    await alert(page);
    await st.shot("error");
    await setMode("ok");
    await page.getByRole("button", { name: "Retry" }).click();
    await done(page);
    const f = fb(await getLog());
    st.body = f.at(-1)?.body;
    st.check(
      f.length === 2 && JSON.stringify(f[0].body) === JSON.stringify(f[1].body),
      `2 identical requests (got ${f.length})`,
    );
  },
  async "toast once per session + string error"(st, { page }) {
    await go(page, "w=toast");
    await page.click("#raise-str");
    await page.getByRole("button", { name: "Tell us" }).click();
    await radio(page, "Idea")
      .click()
      .catch(() => {});
    await page.getByRole("textbox").fill("string err");
    await page.getByRole("button", { name: "Send" }).click();
    await done(page);
    await sleep(2600);
    await st.shot("after-close");
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(
      f.length === 1 &&
        st.body.error?.name === "Error" &&
        st.body.error?.message === "plain string problem",
      `error attached for string reports (got ${JSON.stringify(st.body?.error)})`,
    );
    await page.click("#raise");
    await sleep(600);
    st.check(
      (await page.getByRole("button", { name: "Tell us" }).count()) === 0,
      "toast does not reappear in same session after being used",
    );
  },
  async "toast long error message cut to 300"(st, { page }) {
    await go(page, "w=toast");
    await page.evaluate(() => {
      const b = document.createElement("button");
      b.id = "raise-long";
      b.textContent = "long";
      b.onclick = () => window.__raise?.();
      document.body.append(b);
    });
    st.notes.push(
      "long-message path covered by unit tests in repo; not driven here",
    );
    st.skip = true;
  },
  async "cancel: save ok, cancel fails, retry does not resave"(st, { page }) {
    await page.route("**/api/cancel", (r) => r.abort("failed"));
    await go(page, "w=cancel");
    await page.getByRole("button", { name: "Cancel plan" }).click();
    await radio(page, "Other").click();
    await page.getByRole("textbox").fill("cancel note");
    const d = page.getByRole("dialog");
    await d.getByRole("button", { name: "Cancel plan" }).click();
    await alert(page);
    await st.shot("error");
    st.errorText = await page.locator("[role=alert]").first().textContent();
    await page.unroute("**/api/cancel");
    await d.getByRole("button", { name: /Retry/ }).click();
    await done(page);
    await st.shot("after-retry");
    const log = await getLog();
    st.check(
      fb(log).length === 1,
      `reason saved once across retry (got ${fb(log).length})`,
    );
    st.check(
      log.filter((l) => l.url === "/api/cancel").length === 1,
      "cancel request reached the server once (first attempt never arrived)",
    );
  },
  async "cancel: Keep my plan sends nothing"(st, { page }) {
    await go(page, "w=cancel");
    await page.getByRole("button", { name: "Cancel plan" }).click();
    await radio(page, "Too expensive").click();
    await page.getByRole("button", { name: "Keep my plan" }).click();
    await sleep(500);
    st.check((await getLog()).length === 0, "nothing sent");
    st.check((await page.getByRole("dialog").count()) === 0, "dialog closed");
  },
  async "report: Cancel mid-send (dialog closes?)"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=report");
    await page.getByRole("button", { name: "Report a problem" }).click();
    await radio(page, "Broken").click();
    await page.getByRole("textbox").fill("cancel mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await st.shot("sending");
    const d = page.getByRole("dialog");
    await d
      .getByRole("button", { name: "Cancel" })
      .click({ timeout: 2000 })
      .catch((e) => st.notes.push("Cancel click: " + e.message.split("\n")[0]));
    await sleep(500);
    const open = await page.getByRole("dialog").count();
    st.notes.push(`dialog open after Cancel mid-send: ${open > 0}`);
    await st.shot("after-cancel");
    await sleep(3500);
    await st.shot("after-500");
    const f = fb(await getLog());
    st.check(
      open > 0,
      "Cancel is inert (or dialog stays open) while a report is sending, so a failure can still be shown",
    );
    st.notes.push(
      `requests=${f.length}; dialog open at end: ${(await page.getByRole("dialog").count()) > 0}; trigger text visible: ${await page.getByRole("button", { name: "Report a problem" }).count()}`,
    );
  },
  async "report: Escape mid-send"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=report");
    await page.getByRole("button", { name: "Report a problem" }).click();
    await radio(page, "Broken").click();
    await page.getByRole("textbox").fill("esc mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await page.keyboard.press("Escape");
    await sleep(400);
    const open = await page.getByRole("dialog").count();
    st.check(open > 0, "Escape does not close the dialog while sending");
    await st.shot("after-escape");
    await sleep(3500);
    await st.shot("after-500");
    st.notes.push(
      `dialog open at end: ${(await page.getByRole("dialog").count()) > 0}; error alert visible: ${await page.locator("[role=alert]").count()}`,
    );
  },
  async "response-down: Cancel mid-send"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=response");
    await radio(page, "No").click();
    await chip(page, "Unsafe").click();
    await page.getByRole("textbox").fill("resp cancel");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await st.shot("sending");
    const c = page.getByRole("button", { name: "Cancel" });
    st.notes.push(
      "Cancel aria-disabled=" +
        (await c.getAttribute("aria-disabled")) +
        " disabled=" +
        (await c.isDisabled()),
    );
    await c
      .click({ timeout: 2000, force: true })
      .catch((e) => st.notes.push("Cancel click: " + e.message.split("\n")[0]));
    await sleep(400);
    await st.shot("after-cancel");
    const thumbsBack =
      (await page.getByRole("radio", { name: "Yes" }).count()) > 0;
    st.notes.push("thumbs back after Cancel mid-send: " + thumbsBack);
    await sleep(3500);
    await st.shot("after-500");
    const f = fb(await getLog());
    st.notes.push(
      `final: radios=${await page.getByRole("radio").count()} alert=${await page.locator("[role=alert]").count()} requests=${f.length}`,
    );
    st.check(
      !thumbsBack,
      "Cancel mid-send must not reset the widget while the save is in flight",
    );
  },
  async "floating: outside click mid-send"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=floating");
    await page.getByRole("button", { name: "Feedback" }).last().click();
    await radio(page, "Bug").click();
    await page.getByRole("textbox").fill("floating mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await page.mouse.click(20, 400);
    await sleep(400);
    const open = await page.getByRole("dialog").count();
    st.check(open > 0, "popover stays open while sending (outside click)");
    await st.shot("after-outside-click");
    await sleep(3500);
    await st.shot("after-500");
    st.notes.push(
      `popover open at end: ${(await page.getByRole("dialog").count()) > 0}`,
    );
  },
  async "floating: reopen after failed send keeps draft"(st, { page }) {
    await setMode("http500");
    await go(page, "w=floating");
    const t = page.getByRole("button", { name: "Feedback" }).last();
    await t.click();
    await radio(page, "Idea").click();
    await page.getByRole("textbox").fill("my draft");
    await page.getByRole("button", { name: "Send" }).click();
    await alert(page);
    await page.keyboard.press("Escape");
    await sleep(400);
    await t.click();
    await sleep(400);
    await st.shot("reopened");
    st.check(
      (await page
        .getByRole("textbox")
        .inputValue()
        .catch(() => "")) === "my draft",
      "draft kept after close/reopen following failure",
    );
  },
  async "toast: Dismiss/Escape mid-send stays open"(st, { page }) {
    await setMode("slow500");
    await go(page, "w=toast");
    await page.click("#raise");
    await page.getByRole("button", { name: "Tell us" }).click();
    await page.getByRole("textbox").fill("toast mid-send");
    await page.getByRole("button", { name: "Send" }).click();
    await sleep(500);
    await page.keyboard.press("Escape");
    await sleep(300);
    const open = await page.locator("[data-slot=feedback]").count();
    st.check(open > 0, "Escape does not hide the card while sending");
    await st.shot("after-escape");
    await page
      .getByRole("button", { name: "Close feedback" })
      .click({ timeout: 1500 })
      .catch(() => st.notes.push("Close click blocked"));
    await sleep(300);
    st.check(
      (await page.locator("[data-slot=feedback]").count()) > 0,
      "Close feedback does not hide the card while sending",
    );
    await sleep(3500);
    await st.shot("after-500");
    st.check(
      (await page.locator("[role=alert]").count()) > 0,
      "failure is visible after the 500",
    );
  },
  async "selection report with no note → note ''"(st, { page }) {
    await go(page, "w=selection");
    await page.locator("#p1").click({ clickCount: 3 });
    await page.getByRole("button", { name: "Report" }).click();
    await sleep(300);
    await st.shot("card");
    const send = page.getByRole("button", { name: "Send" });
    st.notes.push(
      "Send disabled with empty note: " + (await send.isDisabled()),
    );
    await send
      .click({ timeout: 3000 })
      .catch((e) =>
        st.check(
          false,
          "cannot Send Report without a note: " + e.message.split("\n")[0],
        ),
      );
    await sleep(600);
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(
      f.length === 1 && st.body.kind === "report" && st.body.note === "",
      "report with skipped note sends note ''",
    );
  },
  async "selection: no bar inside the widget card / in textarea"(st, { page }) {
    await go(page, "w=selection");
    await page.locator("#p1").click({ clickCount: 3 });
    await page.getByRole("button", { name: "Suggest edit" }).click();
    await page.getByRole("textbox").fill("abc def");
    await page.getByRole("textbox").selectText();
    await sleep(400);
    st.check(
      (await page.getByRole("toolbar").count()) === 0,
      "selecting text inside the note textarea does not open another bar",
    );
    await st.shot("textarea-selected");
  },
  async "form: Bug/Idea/Other payloads + pick change keeps note"(st, { page }) {
    await go(page, "w=form");
    await radio(page, "Bug").click();
    await page.getByRole("textbox").fill("kept across kinds");
    await radio(page, "Idea").click();
    st.check(
      (await page.getByRole("textbox").inputValue()) === "kept across kinds",
      "note kept when switching kind",
    );
    await page.getByRole("button", { name: "Send" }).click();
    await done(page);
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.notes.push("Idea tone in Feedback Form: " + st.body?.tone);
    st.check(
      st.body?.value === "idea" && st.body?.note === "kept across kinds",
      "idea payload",
    );
  },
  async "error page: real Next error boundary (digest)"(st, { page }) {
    if (app !== "next") {
      st.skip = true;
      return;
    }
    await page.goto(`${CFG.base}/boom`);
    await sleep(1200);
    await st.shot("boundary");
    const ok = await page.getByText("Something broke on our side.").count();
    st.check(ok > 0, "error boundary rendered app/error.tsx");
    if (!ok) return;
    await page.getByRole("textbox").fill("what I was doing");
    await page.getByRole("button", { name: "Send" }).click();
    await done(page);
    const f = fb(await getLog());
    st.body = f[0]?.body;
    st.check(f.length === 1, "1 request");
    st.check(
      typeof st.body?.digest === "string" && st.body.digest.length > 0,
      `digest present (${st.body?.digest})`,
    );
    st.check(
      !JSON.stringify(st.body).includes("secret boom message"),
      "error message/stack not in report",
    );
  },
};
const browser = await chromium.connectOverCDP(VI.cdp);
for (const [name, fn] of Object.entries(T)) {
  if (!flt.test(name)) continue;
  const st = {
    app,
    scenario: name,
    pass: true,
    checks: [],
    notes: [],
    shots: [],
    consoleErrors: [],
    pageErrors: [],
  };
  st.check = (ok, msg) => {
    st.checks.push({ ok: !!ok, msg });
    if (!ok) st.pass = false;
  };
  const ctx = await browser.newContext({
    viewport: { width: 900, height: 900 },
  });
  const page = await ctx.newPage();
  st.shot = async (tag) => {
    const f = `${SHOTS}/extra__${name.replace(/[^a-z0-9]+/gi, "-")}__${String(++n).padStart(3, "0")}-${tag}.png`;
    await page.screenshot({ path: f }).catch(() => {});
    st.shots.push(path.relative(ROOT, f));
  };
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      st.consoleErrors.push(`${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => st.pageErrors.push(String(e).slice(0, 300)));
  await setMode("ok");
  await resetLog();
  try {
    await fn(st, { page });
  } catch (e) {
    st.pass = false;
    st.checks.push({
      ok: false,
      msg: "exception: " + String(e.message).split("\n")[0],
    });
    await st.shot("exception");
  }
  const log = await getLog().catch(() => []);
  const lf = `${LOGS}/extra__${name.replace(/[^a-z0-9]+/gi, "-")}.json`;
  fs.writeFileSync(lf, JSON.stringify(log, null, 1));
  st.logFile = path.relative(ROOT, lf);
  await ctx.close().catch(() => {});
  await setMode("ok");
  const { check, shot, ...rec } = st;
  fs.appendFileSync(OUT, JSON.stringify(rec) + "\n");
  console.log(
    `${st.skip ? "SKIP" : st.pass ? "PASS" : "FAIL"} ${app} ${name}${
      st.pass
        ? ""
        : "  " +
          st.checks
            .filter((c) => !c.ok)
            .map((c) => c.msg)
            .join(" ; ")
    }`,
  );
}
await browser.close();
