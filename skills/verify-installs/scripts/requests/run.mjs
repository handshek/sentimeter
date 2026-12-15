// Usage: node requests/run.mjs <vite|next> [widgetFilterRegex] [scenarioFilterRegex]
// Drives every widget through every scenario in a fresh browser context; appends results to evidence/results/<app>.jsonl,
// screenshots to evidence/shots/<app>/, per-scenario request-log slices to evidence/logs/<app>/.
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = VI.dir;
const app = process.argv[2];
const wf = new RegExp(process.argv[3] ?? ".", "i"),
  sf = new RegExp(process.argv[4] ?? ".", "i");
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
const OUT = {
  results: `${ROOT}/evidence/results/${app}.jsonl`,
  shots: `${ROOT}/evidence/shots/${app}`,
  logs: `${ROOT}/evidence/logs/${app}`,
};
for (const d of [path.dirname(OUT.results), OUT.shots, OUT.logs])
  fs.mkdirSync(d, { recursive: true });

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

const choice = (scope, name) =>
  scope.locator("label", { has: scope.page ? undefined : undefined }).first();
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
const root = (page) => page.locator("#widget-root");
const dialog = (page) => page.getByRole("dialog");

// ---- widget specs -------------------------------------------------------------------------------------------
const feedbackLike = (id, label, pickName, extra = {}) => ({
  id,
  label,
  noteOptional: true,
  async open(page) {
    return root(page);
  },
  async pick(page) {
    await radio(page, pickName).click();
  },
  note: (s) => s.getByRole("textbox").first(),
  send: (s) => s.getByRole("button", { name: SEND }),
  ...extra,
});
const triggerLike = (id, label, trigger, pickName, extra = {}) => ({
  id,
  label,
  noteRequired: true,
  async open(page) {
    await trigger(page).click();
    const d = dialog(page);
    await d.first().waitFor();
    return d.first();
  },
  async pick(page) {
    await radio(page, pickName).click();
  },
  note: (s) => s.getByRole("textbox").first(),
  send: (s) => s.getByRole("button", { name: SEND }),
  ...extra,
});
export const WIDGETS = [
  feedbackLike("emoji", "Emoji Feedback", "Bad"),
  feedbackLike("like", "Like / Dislike", "No"),
  feedbackLike("star", "Star Rating", "2 stars"),
  feedbackLike("nps", "NPS", "6"),
  {
    id: "survey",
    label: "Survey",
    noteOptional: true,
    async open(page) {
      return root(page);
    },
    async pick(page) {
      await radio(page, "Good").click();
      await page.getByRole("button", { name: "Next" }).click();
      await radio(page, "9").click();
      await page.getByRole("button", { name: "Next" }).click();
      await page.getByText("Dashboard", { exact: true }).click();
      await page.getByText("API", { exact: true }).click();
      await page.getByRole("button", { name: "Next" }).click();
      await radio(page, "Idea").click();
    },
    note: (s) => s.getByRole("textbox").first(),
    send: (s) => s.getByRole("button", { name: SEND }),
  },
  triggerLike("form", "Feedback Form", null, "Bug", {
    async open(page) {
      return root(page);
    },
  }),
  {
    id: "response",
    label: "Response Feedback",
    noteOptional: true,
    async open(page) {
      return root(page);
    },
    async pick(page) {
      await radio(page, "No").click();
      await chip(page, "Too long").click();
      await chip(page, "Not accurate").click();
    },
    note: (s) => s.getByRole("textbox").first(),
    send: (s) => s.getByRole("button", { name: SEND }),
  },
  {
    id: "toast",
    label: "Toast Feedback",
    noteRequired: true,
    async open(page) {
      await page.click("#raise");
      await page.getByRole("button", { name: "Tell us" }).click();
      const s = page.locator("[data-slot=feedback]").first();
      await s.waitFor();
      return s;
    },
    async pick() {},
    note: (s) => s.getByRole("textbox").first(),
    send: (s) => s.getByRole("button", { name: SEND }),
  },
  {
    id: "selection",
    label: "Selection Feedback",
    noteRequired: true,
    async open(page) {
      await page.locator("#p1").click({ clickCount: 3 });
      await page.getByRole("button", { name: "Suggest edit" }).click();
      return page.locator("body");
    },
    async pick() {},
    note: (s) => s.getByRole("textbox").first(),
    send: (s) => s.getByRole("button", { name: SEND }),
  },
  triggerLike(
    "floating",
    "Floating feedback button",
    (p) => p.getByRole("button", { name: "Feedback" }).last(),
    "Bug",
  ),
  triggerLike(
    "report",
    "Report a problem",
    (p) => p.getByRole("button", { name: "Report a problem" }),
    "Broken",
  ),
  {
    id: "error",
    label: "Error page",
    noteRequired: true,
    async open(page) {
      return root(page);
    },
    async pick() {},
    note: (s) => s.getByRole("textbox").first(),
    send: (s) => s.getByRole("button", { name: SEND }),
  },
  feedbackLike("helpful", "Was this helpful?", "No"),
  feedbackLike("aftertask", "After-task rating", "Bad"),
  triggerLike(
    "cancel",
    "Cancel-flow survey",
    (p) => p.getByRole("button", { name: "Cancel plan" }),
    "Too expensive",
    { noteRequired: false, noteOptional: true },
  ),
];
WIDGETS.find((w) => w.id === "form").open = async (page) => root(page);

// ---- helpers ------------------------------------------------------------------------------------------------
let shotN = 0;
async function shot(page, tag, st) {
  const f = `${OUT.shots}/${st.W.id}__${st.name}__${String(++shotN).padStart(3, "0")}-${tag}.png`;
  await page.screenshot({ path: f }).catch(() => {});
  st.shots.push(path.relative(ROOT, f));
}
const feedbackReqs = (log) => log.filter((l) => l.url === "/api/feedback");
const doneText = /Thanks|Got it|Sorry about|We.ll look|cancelled|thank/i;
async function waitDone(page, ms = 9000) {
  await page.waitForFunction(
    (src) =>
      [...document.querySelectorAll("[role=status]")].some((e) =>
        new RegExp(src, "i").test(e.textContent || ""),
      ),
    doneText.source,
    { timeout: ms },
  );
}
const waitAlert = (page, ms = 9000) =>
  page
    .locator("[role=alert]")
    .first()
    .waitFor({ state: "visible", timeout: ms });
async function drive(page, W, note) {
  await page.goto(
    `${CFG.base}/?w=${W.id}${page._nosubmit ? "&nosubmit=1" : ""}`,
  );
  await page.waitForLoadState("networkidle").catch(() => {});
  await sleep(300);
  const scope = await W.open(page);
  await W.pick(page);
  if (note != null) {
    const nb = W.note(scope);
    await nb.waitFor({ timeout: 4000 });
    await nb.fill(note);
  }
  return scope;
}
function check(st, ok, msg) {
  st.checks.push({ ok: !!ok, msg });
  if (!ok) st.pass = false;
}
async function controlsState(page, W, scope) {
  return scope.evaluate((el) =>
    [...el.querySelectorAll("input,textarea,button,select")]
      .filter(
        (c) =>
          c.checkVisibility?.({ checkVisibilityCSS: true }) !== false &&
          !c.closest("[inert]") &&
          !c.disabled &&
          !c.readOnly &&
          !c.closest("[aria-disabled=true]") &&
          !/Dismiss|Close|Try again/.test(
            c.getAttribute("aria-label") || c.textContent || "",
          ),
      )
      .map(
        (c) =>
          `${c.tagName.toLowerCase()}:${c.getAttribute("aria-label") || c.textContent?.trim().slice(0, 20) || c.type}`,
      ),
  );
}
const noteOf = (b) => (b?.answers ? b.answers.at(-1)?.note : b?.note);
const bodyOf = (log) => feedbackReqs(log).map((l) => l.body);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- scenarios ----------------------------------------------------------------------------------------------
const SCEN = {
  async happy(st, { page, W }) {
    const scope = await drive(page, W, "happy note ✓");
    await shot(page, "before-send", st);
    await W.send(scope).click();
    await waitDone(page).catch(() =>
      check(st, false, "no thank-you status after send"),
    );
    await shot(page, "after-send", st);
    const log = await getLog();
    st.log = log;
    const f = feedbackReqs(log);
    check(st, f.length === 1, `exactly 1 POST /api/feedback (got ${f.length})`);
    st.body = f[0]?.body;
    st.headers = f[0]?.headers && {
      "content-type": f[0].headers["content-type"],
      "x-widget": f[0].headers["x-widget"],
    };
    if (W.id === "cancel")
      check(
        st,
        log.filter((l) => l.url === "/api/cancel").length === 1,
        "exactly 1 POST /api/cancel",
      );
    if (W.id === "survey")
      check(
        st,
        log.filter((l) => l.url === "/api/step").length === 4,
        `onStep fired 4x (got ${log.filter((l) => l.url === "/api/step").length})`,
      );
    if (W.id === "survey")
      st.steps = log.filter((l) => l.url === "/api/step").map((l) => l.body);
  },
  async badjson(st, { page, W }) {
    await setMode("badjson");
    const scope = await drive(page, W, "note badjson");
    await W.send(scope).click();
    await waitDone(page).catch(() =>
      check(
        st,
        false,
        "no thank-you after 200+invalid JSON (docs handler never parses body)",
      ),
    );
    check(st, feedbackReqs(await getLog()).length === 1, "1 request");
  },
  async http500(st, { page, W }) {
    await failRetry(st, { page, W }, "http500");
  },
  async slow500(st, { page, W }) {
    await failRetry(st, { page, W }, "slow500");
  },
  async network(st, { page, W }) {
    await failRetry(st, { page, W }, "network");
  },
  async abort(st, { page, W }) {
    await failRetry(st, { page, W }, "abort");
  },
  async slow(st, { page, W }) {
    await setMode("slow");
    const scope = await drive(page, W, "slow note");
    await W.send(scope).click();
    await sleep(500);
    await shot(page, "sending", st);
    const sending = await page
      .locator("[data-state=sending],[aria-busy=true]")
      .count();
    check(
      st,
      sending > 0,
      "sending state present (data-state=sending / aria-busy)",
    );
    const en = await controlsState(
      page,
      W,
      W.id === "toast" || W.id === "selection" ? page.locator("body") : scope,
    );
    st.enabledWhileSending = en;
    check(
      st,
      en.filter(
        (x) =>
          !/Dismiss|Close|away|Raise|Simulate|Feedback$|Report a problem/.test(
            x,
          ),
      ).length === 0,
      `controls disabled while sending (still enabled: ${en.join(", ") || "none"})`,
    );
    // try to change the pick / note mid-send: the saved payload must still be the one that was sent
    const radios = scope.getByRole("radio");
    const rc = await radios.count().catch(() => 0);
    if (rc > 1)
      await scope
        .locator("label", { has: radios.nth(rc - 1) })
        .click({ force: true, timeout: 1500 })
        .catch(() => {});
    const nb = W.note(scope);
    await nb.pressSequentially("ZZZ", { timeout: 1500 }).catch(() => {});
    st.noteAfterTypingMidSend = await nb.inputValue().catch(() => null);
    check(
      st,
      st.noteAfterTypingMidSend === "slow note",
      `typing mid-send is ignored (note now ${JSON.stringify(st.noteAfterTypingMidSend)})`,
    );
    await waitDone(page).catch(() =>
      check(st, false, "no thank-you after slow ok"),
    );
    const fr = feedbackReqs(await getLog());
    check(st, fr.length === 1, `1 request (got ${fr.length})`);
    st.body = fr[0]?.body;
  },
  async dblclick(st, { page, W }) {
    await setMode("slow");
    const scope = await drive(page, W, "dbl note");
    await W.send(scope)
      .dblclick()
      .catch((e) => st.notes.push("dblclick: " + e.message.split("\n")[0]));
    await sleep(3600);
    await shot(page, "after", st);
    check(
      st,
      feedbackReqs(await getLog()).length === 1,
      `double-click Send sends once (got ${feedbackReqs(await getLog()).length})`,
    );
  },
  async enter2(st, { page, W }) {
    await setMode("slow");
    const scope = await drive(page, W, "enter note");
    await W.send(scope).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await sleep(3600);
    await shot(page, "after", st);
    check(
      st,
      feedbackReqs(await getLog()).length === 1,
      `Enter twice sends once (got ${feedbackReqs(await getLog()).length})`,
    );
  },
  async edge5000(st, { page, W }) {
    await edge(
      st,
      { page, W },
      "Lorem ipsum dolor sit amet. ".repeat(200).slice(0, 4990) + "END_OF_5000",
      "5000-char note kept in full",
      (b, n) => b.note === n,
    );
  },
  async unicode(st, { page, W }) {
    await edge(
      st,
      { page, W },
      "مرحبا بالعالم ‏שלום 👨‍👩‍👧‍👦 🇯🇵 é(é) ‮evil‬ ZWJ‍test",
      "emoji/RTL note round-trips exactly",
      (b, n) => b.note === n.trim(),
      true,
    );
  },
  async whitespace(st, { page, W }) {
    const scope = await drive(page, W, null);
    const nb = W.note(scope);
    await nb.waitFor({ timeout: 4000 }).catch(() => {});
    await nb.fill("   \n\t  ");
    const btn = W.send(scope);
    const disabled = await btn.isDisabled();
    st.sendDisabledWithWhitespaceNote = disabled;
    await shot(page, "whitespace", st);
    if (W.noteRequired) {
      check(
        st,
        disabled,
        "Send stays disabled for whitespace-only note when note is required",
      );
      if (!disabled) {
        await btn.click();
        await sleep(800);
        st.body = feedbackReqs(await getLog())[0]?.body;
        check(
          st,
          false,
          `whitespace-only sent as note=${JSON.stringify(st.body?.note)}`,
        );
      }
    } else {
      await btn.click();
      await waitDone(page).catch(() => check(st, false, "no thank-you"));
      const b = feedbackReqs(await getLog())[0]?.body;
      st.body = b;
      check(
        st,
        b && noteOf(b) === "",
        `optional note: whitespace-only trimmed to "" (got ${JSON.stringify(noteOf(b))})`,
      );
    }
  },
  async html(st, { page, W }) {
    const note = `<script>window.__xss=1</script><img src=x onerror="window.__xss=2"><b id="injected">bold</b> &amp; "q" 'q' \${7*7} {{7*7}}`;
    await edge(
      st,
      { page, W },
      note,
      "HTML text sent verbatim",
      (b, n) => b.note === n,
    );
    const x = await page.evaluate(() => ({
      xss: window.__xss ?? null,
      injected: !!document.querySelector("#injected,img[src=x]"),
      scripts: [...document.scripts].filter((s) => /__xss/.test(s.textContent))
        .length,
    }));
    check(
      st,
      x.xss === null && !x.injected && x.scripts === 0,
      `HTML inert (window.__xss=${x.xss}, injected=${x.injected})`,
    );
  },
  async navsoft(st, { page, W }) {
    await nav(st, { page, W }, "#away-soft");
  },
  async navhard(st, { page, W }) {
    await nav(st, { page, W }, "#away-hard");
  },
  async nosubmit(st, { page, W }) {
    page._nosubmit = true;
    const cons = [];
    page.on("console", (m) =>
      cons.push(`${m.type()}: ${m.text().slice(0, 300)}`),
    );
    const scope = await drive(page, W, "local only note");
    await W.send(scope).click();
    await waitDone(page).catch(() =>
      check(st, false, "no thank-you without onSubmit"),
    );
    await shot(page, "after", st);
    await sleep(300);
    const log = await getLog();
    st.log = log;
    const fl = feedbackReqs(log);
    if (W.id === "error")
      st.notes.push(
        "N/A: Error page has no onSubmit prop; sendReport is edited in the host file (this host's edit posts)",
      );
    else
      check(
        st,
        fl.length === 0,
        `no feedback sent without onSubmit (got ${fl.length}${log.length !== fl.length ? `; other requests: ${log.filter((l) => l.url !== "/api/feedback").map((l) => l.url)}` : ""})`,
      );
    st.consoleMessages = cons.filter((c) => !/^(debug)/.test(c));
  },
};
async function edge(st, { page, W }, note, msg, pred, typed) {
  await page.goto(`${CFG.base}/?w=${W.id}`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await sleep(300);
  const scope = await W.open(page);
  await W.pick(page);
  const nb = W.note(scope);
  await nb.waitFor({ timeout: 4000 });
  if (typed) {
    await nb.click();
    await page.keyboard.insertText(note);
  } else await nb.fill(note);
  st.noteLenTyped = (await nb.inputValue()).length;
  st.maxLength = await nb.getAttribute("maxlength");
  await shot(page, "typed", st);
  await W.send(scope).click();
  await waitDone(page).catch(() => check(st, false, "no thank-you"));
  await shot(page, "after", st);
  const f = feedbackReqs(await getLog());
  st.log = f;
  check(st, f.length === 1, `1 request (got ${f.length})`);
  const b0 = f[0]?.body;
  const sent = noteOf(b0);
  const b = b0 && { ...b0, note: sent };
  st.body =
    b0 &&
    (typeof sent === "string" && sent.length > 300
      ? {
          ...b0,
          [b0.answers ? "answers[3].note" : "note"]:
            `${sent.slice(0, 40)}…(${sent.length} chars)…${sent.slice(-12)}`,
          ...(b0.answers ? { answers: undefined } : {}),
        }
      : b0);
  check(
    st,
    b && pred(b, note),
    `${msg} (sent ${sent?.length} of ${note.length} chars)`,
  );
}
async function nav(st, { page, W }, sel) {
  await setMode("slow");
  const scope = await drive(page, W, "nav note");
  await W.send(scope).click();
  await sleep(250);
  await page
    .click(sel, { force: true })
    .catch((e) => st.notes.push("click: " + e.message.split("\n")[0]));
  await sleep(4200);
  await shot(page, "after-nav", st);
  const log = await getLog();
  check(
    st,
    feedbackReqs(log).length === 1,
    `1 request after navigating away mid-send (got ${feedbackReqs(log).length})`,
  );
  check(
    st,
    st.pageErrors.length === 0,
    `no uncaught errors after unmount (${st.pageErrors.join(" | ") || "none"})`,
  );
}
async function failRetry(st, { page, W }, mode) {
  const NOTE = `keep me ${mode} ✓`;
  if (mode === "abort")
    await page.route("**/api/feedback", (r) => r.abort("failed"));
  else await setMode(mode);
  const scope = await drive(page, W, NOTE);
  await W.send(scope).click();
  if (mode === "slow500") {
    await sleep(500);
    check(
      st,
      (await page.locator("[data-state=sending],[aria-busy=true]").count()) > 0,
      "sending state shown during slow request",
    );
  }
  await waitAlert(page, 9000).catch(() =>
    check(st, false, "no error shown (role=alert)"),
  );
  await shot(page, "error", st);
  st.errorText = await page
    .locator("[role=alert]")
    .first()
    .textContent()
    .catch(() => null);
  const nb = W.note(scope);
  const kept = await nb.inputValue().catch(() => null);
  check(
    st,
    kept === NOTE,
    `note kept after error (got ${JSON.stringify(kept)})`,
  );
  const retry = await W.send(scope)
    .first()
    .textContent()
    .catch(() => "");
  st.retryLabel = retry;
  check(
    st,
    /Retry/.test(retry ?? ""),
    `button reads Retry (got ${JSON.stringify(retry)})`,
  );
  const first = feedbackReqs(await getLog());
  if (mode === "abort") await page.unroute("**/api/feedback");
  else await setMode("ok");
  await W.send(scope).click();
  await waitDone(page).catch(() =>
    check(st, false, "no thank-you after Retry"),
  );
  await shot(page, "after-retry", st);
  const log = await getLog();
  st.log = log;
  const f = feedbackReqs(log);
  const expectN = mode === "abort" ? 1 : 2;
  check(
    st,
    f.length === expectN,
    `${expectN} request(s) total: failed attempt${mode === "abort" ? " (never reached server)" : ""} + 1 retry (got ${f.length})`,
  );
  if (mode !== "abort")
    check(
      st,
      f.length === 2 && eq(f[0].body, f[1].body),
      "Retry body identical to first attempt",
    );
  st.body = f.at(-1)?.body;
  if (W.id === "cancel")
    check(
      st,
      log.filter((l) => l.url === "/api/cancel").length === 1,
      `/api/cancel called once after retry (got ${log.filter((l) => l.url === "/api/cancel").length})`,
    );
}

// ---- runner -------------------------------------------------------------------------------------------------
const ORDER = [
  "happy",
  "badjson",
  "http500",
  "slow500",
  "network",
  "abort",
  "slow",
  "dblclick",
  "enter2",
  "edge5000",
  "unicode",
  "whitespace",
  "html",
  "navsoft",
  "navhard",
  "nosubmit",
];
const browser = await chromium.connectOverCDP(VI.cdp);
for (const W of WIDGETS) {
  if (!wf.test(W.id)) continue;
  for (const name of ORDER) {
    if (!sf.test(name)) continue;
    const st = {
      app,
      widget: W.id,
      scenario: name,
      pass: true,
      checks: [],
      notes: [],
      shots: [],
      consoleErrors: [],
      pageErrors: [],
      W,
      name,
    };
    const ctx = await browser.newContext({
      viewport: { width: 900, height: 900 },
    });
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (["error", "warning"].includes(m.type()))
        st.consoleErrors.push(`${m.type()}: ${m.text().slice(0, 300)}`);
    });
    page.on("pageerror", (e) => st.pageErrors.push(String(e).slice(0, 300)));
    await setMode("ok");
    await resetLog();
    try {
      await SCEN[name](st, { page, W });
    } catch (e) {
      st.pass = false;
      st.checks.push({
        ok: false,
        msg: "exception: " + String(e.message).split("\n")[0],
      });
      await shot(page, "exception", st);
    }
    st.log ??= await getLog().catch(() => []);
    fs.writeFileSync(
      `${OUT.logs}/${W.id}__${name}.json`,
      JSON.stringify(st.log, null, 1),
    );
    await ctx.close().catch(() => {});
    await setMode("ok");
    const { W: _w, name: _n, log, ...rec } = st;
    rec.logFile = path.relative(ROOT, `${OUT.logs}/${W.id}__${name}.json`);
    fs.appendFileSync(OUT.results, JSON.stringify(rec) + "\n");
    console.log(
      `${st.pass ? "PASS" : "FAIL"} ${app} ${W.id} ${name}${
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
}
await browser.close();
