// usage: node flows.mjs <label> <baseUrl> <receivedJsonlPath> [slug...] — drives each widget (pick, note, send), screenshots each step, saves payload delta + result to evidence/results/<label>.json
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "fs";
const [, , label, base, recv, ...only] = process.argv;
const ev = VI.evidence + "/";
fs.mkdirSync(ev + `screenshots/${label}`, { recursive: true });
fs.mkdirSync(ev + "results", { recursive: true });
const NOTE = "docs-only test note";
const lines = () =>
  fs.existsSync(recv)
    ? fs.readFileSync(recv, "utf8").split("\n").filter(Boolean)
    : [];
const pick = async (p, name) => {
  const r = p.getByRole("radio", { name, exact: true }).first();
  await r.click({ force: true, timeout: 5000 });
};
const note = async (p, text = NOTE) => {
  const t = p.getByRole("textbox").first();
  await t.fill(text);
};
const click = async (p, name, o = {}) =>
  p
    .getByRole("button", { name, exact: o.exact ?? true })
    .first()
    .click({ timeout: 5000 });
const flows = {
  "emoji-feedback": async (p, shot) => {
    await pick(p, "Bad");
    await shot("picked");
    await note(p);
    await shot("note");
    await click(p, "Send");
  },
  "like-dislike": async (p, shot) => {
    await pick(p, "No");
    await shot("picked");
    await note(p);
    await click(p, "Send");
  },
  "star-rating": async (p, shot) => {
    await pick(p, "4 stars");
    await shot("picked");
    await note(p);
    await click(p, "Send");
  },
  nps: async (p, shot) => {
    await pick(p, "9");
    await shot("picked");
    await note(p);
    await click(p, "Send");
  },
  survey: async (p, shot) => {
    await shot("intro");
    await click(p, "Start");
    await pick(p, "Good");
    await shot("step1");
    await click(p, "Next");
    await pick(p, "8");
    await shot("step2");
    await click(p, "Next");
    await p.getByRole("checkbox").first().check({ force: true });
    await p.getByRole("checkbox").nth(2).check({ force: true });
    await shot("step3");
    await click(p, "Next");
    await pick(p, "Idea");
    await note(p);
    await shot("step4");
    await click(p, "Finish");
  },
  "feedback-form": async (p, shot) => {
    await pick(p, "Bug");
    await shot("picked");
    await note(p);
    await click(p, "Send");
  },
  "response-feedback": async (p, shot) => {
    await pick(p, "No");
    await shot("down");
    await p.getByRole("checkbox").first().check({ force: true });
    await p.getByRole("checkbox").nth(1).check({ force: true });
    await note(p);
    await shot("reasons");
    await click(p, "Send");
  },
  "response-feedback-up": async (p, shot) => {
    await pick(p, "Yes");
    await shot("sent");
  },
  "toast-feedback": async (p, shot) => {
    await click(p, "Simulate a failed request");
    await p.waitForTimeout(600);
    await shot("toast");
    await click(p, "Tell us");
    await p.waitForTimeout(500);
    await shot("card");
    await note(p);
    await click(p, "Send");
  },
  "selection-feedback": async (p, shot) => {
    await p.evaluate(() => {
      const el = document.querySelector("main p:not(:first-child), main p");
      const para = [...document.querySelectorAll("main p")].pop();
      const r = document.createRange();
      r.setStart(para.firstChild, 5);
      r.setEnd(para.firstChild, 40);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      para.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      document.dispatchEvent(new Event("selectionchange"));
    });
    await p.waitForTimeout(600);
    await shot("bar");
    await click(p, "Suggest edit");
    await p.waitForTimeout(500);
    await shot("card");
    await note(p);
    await click(p, "Send");
  },
  "floating-feedback": async (p, shot) => {
    await p
      .getByRole("button", { name: "Feedback", exact: true })
      .last()
      .click({ timeout: 5000 });
    await p.waitForTimeout(500);
    await shot("open");
    await pick(p, "Bug");
    await note(p);
    await shot("note");
    await click(p, "Send");
  },
  "report-problem": async (p, shot) => {
    await click(p, "Report a problem");
    await p.waitForTimeout(500);
    await shot("open");
    await pick(p, "Broken");
    await note(p);
    await shot("note");
    await click(p, "Send");
  },
  "error-feedback": async (p, shot) => {
    await click(p, "Break the page");
    await p.waitForTimeout(1200);
    await shot("error-page");
    await note(p);
    await shot("note");
    await click(p, "Send");
  },
  "was-this-helpful": async (p, shot) => {
    await pick(p, "Yes");
    await shot("picked");
    await click(p, "Send");
  },
  "after-task-rating": async (p, shot) => {
    await pick(p, "Good");
    await shot("picked");
    await click(p, "Send");
  },
  "cancel-flow-survey": async (p, shot) => {
    await click(p, "Cancel plan");
    await p.waitForTimeout(500);
    await shot("open");
    await p.getByRole("radio").nth(0).click({ force: true });
    await note(p);
    await shot("note");
    await click(p, "Cancel plan");
  },
};
const slugs = only.length ? only : Object.keys(flows);
const b = await chromium.connectOverCDP(VI.cdp);
const ctx = b.contexts()[0];
const results = {};
for (const s of slugs) {
  const page = s.replace(/-up$/, "");
  const before = lines().length;
  const p = await ctx.newPage();
  await p.setViewportSize({ width: 800, height: 700 });
  const errs = [];
  p.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text().slice(0, 300));
  });
  p.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  const shot = async (n) =>
    p.screenshot({ path: ev + `screenshots/${label}/${s}-${n}.png` });
  let status = "ok",
    err = null;
  try {
    await p.goto(`${base}/w/${page}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(500);
    await flows[s](p, shot);
    await p.waitForTimeout(1200);
    await shot("after-send");
  } catch (e) {
    status = "flow-error";
    err = e.message.split("\n").slice(0, 3).join(" | ");
    await shot("failed").catch(() => {});
  }
  const got = lines()
    .slice(before)
    .map((l) => JSON.parse(l));
  results[s] = {
    status,
    err,
    reached: got.length,
    payloads: got,
    consoleErrors: errs,
  };
  console.log(
    s,
    status,
    "reached=" + got.length,
    err ?? "",
    JSON.stringify(got.map((g) => g.body)).slice(0, 300),
  );
  await p.close();
}
fs.writeFileSync(
  ev + `results/${label}-${only.length ? only.join("_") : "all"}.json`,
  JSON.stringify(results, null, 2),
);
await b.close();
