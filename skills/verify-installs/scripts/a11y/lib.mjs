// Shared harness: CDP connect, key-only helpers, per-state snapshot (axe + AX tree + focus + targets).
// Usage: import { open, snap, ... } from "./lib.mjs"
import { chromium, axeSource } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "node:fs";
import path from "node:path";
export const BASE = process.env.BASE ?? `http://127.0.0.1:${VI.port(0)}`;
export const EV = VI.evidence;
const AXE = axeSource();

export async function browser() {
  return chromium.connectOverCDP(VI.cdp);
}

/** open a widget page in a fresh context. opts: {reducedMotion, forcedColors, viewport, deviceScaleFactor} */
export async function open(br, name, opts = {}) {
  const ctx = await br.newContext({
    viewport: opts.viewport ?? { width: 900, height: 800 },
    reducedMotion: opts.reducedMotion ?? "no-preference",
    forcedColors: opts.forcedColors ?? "none",
    colorScheme: opts.colorScheme ?? "light",
    deviceScaleFactor: opts.deviceScaleFactor ?? 1,
  });
  const page = await ctx.newPage();
  page.__events = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      page.__events.push(`${m.type()}: ${m.text()}`.slice(0, 300));
  });
  page.on("pageerror", (e) =>
    page.__events.push("pageerror: " + String(e).slice(0, 300)),
  );
  await page.goto(`${BASE}${opts.path ?? "/w/" + name}`, {
    waitUntil: "networkidle",
  });
  await page.evaluate(() => {
    window.__live = [];
  });
  // live-region recorder: logs text added to role=status/alert/aria-live nodes
  await page.evaluate(() => {
    const liveOf = (n) => {
      const e = n.nodeType === 1 ? n : n.parentElement;
      return e?.closest?.("[role=status],[role=alert],[aria-live]");
    };
    const rec = (el, why) => {
      const t = (el.textContent || "").trim();
      if (t)
        window.__live.push({
          t: Math.round(performance.now()),
          role:
            el.getAttribute("role") ||
            "aria-live=" + el.getAttribute("aria-live"),
          why,
          text: t.slice(0, 120),
        });
    };
    new MutationObserver((ms) => {
      for (const m of ms) {
        const el = liveOf(m.target);
        if (el) rec(el, "change-inside");
        for (const a of m.addedNodes) {
          if (a.nodeType !== 1) continue;
          const own = liveOf(a);
          if (own) rec(own, "added-inside");
          else
            a.querySelectorAll?.(
              "[role=status],[role=alert],[aria-live]",
            ).forEach((x) => rec(x, "live-region-inserted"));
        }
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  return { ctx, page };
}

export const key = async (page, k, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(k);
    await page.waitForTimeout(60);
  }
};
export const type = async (page, s) => {
  await page.keyboard.type(s, { delay: 10 });
};
export const setFail = (on) =>
  fetch(`${BASE}/api/fail`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ on }),
  });
export const server = async () => (await fetch(`${BASE}/api/feedback`)).json();
export const clearLog = () =>
  fetch(`${BASE}/api/feedback`, { method: "DELETE" });

/** description of document.activeElement incl. visibility + focus indicator */
export async function focusInfo(page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body || a === document.documentElement)
      return { lost: true, tag: a?.tagName };
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    const name =
      a.getAttribute("aria-label") ||
      (a.getAttribute("aria-labelledby") &&
        document.getElementById(a.getAttribute("aria-labelledby"))
          ?.textContent) ||
      a.labels?.[0]?.textContent ||
      a.innerText?.trim().slice(0, 40) ||
      a.getAttribute("placeholder") ||
      a.id ||
      "";
    const hidden =
      r.width === 0 ||
      r.height === 0 ||
      cs.visibility === "hidden" ||
      cs.display === "none" ||
      cs.opacity === "0" ||
      !!a.closest("[aria-hidden=true],[inert]");
    // focus ring may live on the element or on a labelled wrapper (peer/has pattern)
    const ring = {
      outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
      shadow: cs.boxShadow,
      offscreen:
        r.bottom < 0 ||
        r.top > innerHeight ||
        r.right < 0 ||
        r.left > innerWidth,
    };
    return {
      tag: a.tagName.toLowerCase(),
      role: a.getAttribute("role"),
      type: a.getAttribute("type"),
      name: name.slice(0, 60),
      checked: a.checked ?? a.getAttribute("aria-checked"),
      rect: {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      },
      hidden,
      ...ring,
      focusVisible: a.matches(":focus-visible"),
    };
  });
}

/** Compact AX tree (non-ignored nodes) via CDP, scoped to #main + dialogs/popovers. */
export async function axTree(page, scope = "body") {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  await cdp.detach();
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const out = [];
  const walk = (n, d) => {
    const ign = n.ignored;
    const role = n.role?.value;
    const name = n.name?.value;
    const props = (n.properties ?? [])
      .filter((p) =>
        [
          "checked",
          "selected",
          "pressed",
          "expanded",
          "disabled",
          "required",
          "invalid",
          "busy",
          "live",
          "atomic",
          "modal",
          "haspopup",
          "focused",
          "orientation",
          "level",
          "readonly",
          "multiselectable",
        ].includes(p.name),
      )
      .map((p) => `${p.name}=${p.value.value}`);
    const skip =
      ign || ["generic", "none", "InlineTextBox", "LineBreak"].includes(role);
    if (!skip && !(role === "StaticText" && !name))
      out.push(
        "  ".repeat(d) +
          `${role}${name ? ` "${String(name).slice(0, 80)}"` : ""}${n.description?.value ? ` desc="${n.description.value.slice(0, 60)}"` : ""}${props.length ? " [" + props.join(", ") + "]" : ""}`,
      );
    for (const c of n.childIds ?? [])
      if (byId.get(c)) walk(byId.get(c), skip ? d : d + 1);
  };
  walk(nodes[0], 0);
  return out.join("\n");
}

export async function axe(page, context) {
  await page.evaluate(AXE);
  return page.evaluate(async (ctx) => {
    const r = await window.axe.run(ctx ? { include: [[ctx]] } : document, {
      resultTypes: ["violations", "incomplete"],
    });
    const slim = (a) =>
      a.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 6).map((n) => ({
          target: n.target,
          html: (n.html ?? "").slice(0, 200),
          msg: String(n.failureSummary ?? "").slice(0, 250),
        })),
      }));
    return { violations: slim(r.violations), incomplete: slim(r.incomplete) };
  }, context);
}

/** interactive targets inside scope: size + name + role */
export async function targets(page, scope = "body") {
  return page.evaluate((sc) => {
    const root = document.querySelector(sc) ?? document.body;
    const els = [
      ...root.querySelectorAll(
        "button,[role=button],input,textarea,select,a[href],[role=radio],[role=checkbox],[role=menuitem],[tabindex]",
      ),
    ];
    return els
      .filter((e) => {
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        return r.width > 0 && r.height > 0 && cs.visibility !== "hidden";
      })
      .map((e) => {
        const r = e.getBoundingClientRect();
        // radios are visually hidden inputs: measure the nearest visible label/ancestor too
        let box = r;
        if (
          e.tagName === "INPUT" &&
          (e.type === "radio" || e.type === "checkbox")
        ) {
          const l = e.closest("label");
          if (l) box = l.getBoundingClientRect();
        }
        const name = String(
          e.getAttribute("aria-label") ||
            (e.getAttribute("aria-labelledby")
              ? e
                  .getAttribute("aria-labelledby")
                  .split(" ")
                  .map((i) => document.getElementById(i)?.textContent)
                  .join(" ")
              : "") ||
            e.labels?.[0]?.textContent?.trim() ||
            e.innerText?.trim().slice(0, 40) ||
            e.getAttribute("placeholder") ||
            "",
        );
        return {
          tag: e.tagName.toLowerCase(),
          type: e.getAttribute("type"),
          role: e.getAttribute("role"),
          name: name.slice(0, 50),
          w: Math.round(box.width),
          h: Math.round(box.height),
          inputW: Math.round(r.width),
          inputH: Math.round(r.height),
        };
      });
  }, scope);
}

/** Full snapshot of one state: writes axe json, ax tree, screenshot, focus info; returns summary. */
export async function snap(
  page,
  widget,
  state,
  { scope = "body", axeScope } = {},
) {
  const dir = path.join(EV, widget);
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, state.replace(/[^a-z0-9-]+/gi, "_"));
  const [a, tree, tg, fi, live] = await Promise.all([
    axe(page, axeScope),
    axTree(page),
    targets(page, scope),
    focusInfo(page),
    page.evaluate(() => (window.__live ?? []).slice(-8)),
  ]);
  fs.writeFileSync(base + ".axe.json", JSON.stringify(a, null, 2));
  fs.writeFileSync(base + ".ax.txt", tree);
  fs.writeFileSync(
    base + ".targets.json",
    JSON.stringify({ focus: fi, targets: tg, live }, null, 2),
  );
  await page.screenshot({ path: base + ".png" });
  const small = tg.filter((t) => Math.min(t.w, t.h) < 44);
  const sum = {
    widget,
    state,
    axeViolations: a.violations.map((v) => `${v.id}(${v.impact})`),
    axeIncomplete: a.incomplete.map((v) => v.id),
    focus: fi.lost
      ? "LOST→body"
      : `${fi.tag}${fi.role ? "[" + fi.role + "]" : ""} "${fi.name}" ${fi.rect.w}x${fi.rect.h}${fi.hidden ? " HIDDEN" : ""}${fi.focusVisible ? "" : " (not :focus-visible)"}`,
    small: small.map(
      (t) =>
        `${t.tag}${t.role ? "[" + t.role + "]" : ""} "${t.name}" ${t.w}x${t.h}`,
    ),
    live: live.map((l) => `${l.role}:${l.text}`),
  };
  console.log(JSON.stringify(sum));
  (globalThis.__sums ??= []).push(sum);
  return sum;
}

/** Tab through page recording focus order (document order vs focus order check). */
export async function tabOrder(page, max = 30, back = false) {
  const seq = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
    await page.waitForTimeout(40);
    const f = await focusInfo(page);
    seq.push(f);
    if (f.lost) {
      break;
    }
  }
  return seq;
}

/** focus ring check: screenshot clip around active element, compare to blurred. returns pixel-diff ratio */
export async function ringDiff(page, widget, label) {
  const box = await page.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    const r = a.getBoundingClientRect();
    const wrapper = a.closest("label") ?? a;
    const w = wrapper.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(r.x, w.x) - 8),
      y: Math.max(0, Math.min(r.y, w.y) - 8),
      width: Math.max(r.width, w.width) + 16,
      height: Math.max(r.height, w.height) + 16,
    };
  });
  if (!box) return null;
  const dir = path.join(EV, widget);
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `ring-${label}`.replace(/[^a-z0-9-_]+/gi, "_"));
  const focused = await page.screenshot({ clip: box });
  await page.evaluate(() => {
    window.__ringEl = document.activeElement;
    document.activeElement.blur();
  });
  const blurred = await page.screenshot({ clip: box });
  await page.evaluate(() => window.__ringEl?.focus({ focusVisible: true }));
  fs.writeFileSync(f + ".focused.png", focused);
  fs.writeFileSync(f + ".blurred.png", blurred);
  const r = await page.evaluate(
    async ([a, b]) => {
      const load = (s) =>
        new Promise((res) => {
          const i = new Image();
          i.onload = () => res(i);
          i.src = "data:image/png;base64," + s;
        });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const c = (i) => {
        const k = document.createElement("canvas");
        k.width = i.width;
        k.height = i.height;
        const x = k.getContext("2d");
        x.drawImage(i, 0, 0);
        return x.getImageData(0, 0, i.width, i.height).data;
      };
      const da = c(ia),
        db = c(ib);
      let d = 0;
      for (let i = 0; i < da.length; i += 4)
        if (
          Math.abs(da[i] - db[i]) +
            Math.abs(da[i + 1] - db[i + 1]) +
            Math.abs(da[i + 2] - db[i + 2]) >
          30
        )
          d++;
      return d / (da.length / 4);
    },
    [focused.toString("base64"), blurred.toString("base64")],
  );
  return r;
}

/** Tab (or Shift+Tab) until the focused element's name matches re; returns the visited names. Fails soft. */
export async function tabTo(page, re, { max = 15, back = false } = {}) {
  const seen = [];
  for (let i = 0; i < max; i++) {
    const f = await focusInfo(page);
    if (!f.lost && re.test(f.name || "")) {
      seen.push(f.name);
      return { ok: true, seen };
    }
    seen.push(f.lost ? "<body>" : f.name || f.tag);
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
    await page.waitForTimeout(60);
  }
  return { ok: false, seen };
}
export const L = (...a) => console.log("##", ...a);
export async function F(page, tag) {
  const f = await focusInfo(page);
  L(
    tag,
    f.lost
      ? "FOCUS LOST→body"
      : `${f.tag}${f.role ? "[" + f.role + "]" : ""} "${f.name}" ${f.rect.w}x${f.rect.h}${f.hidden ? " HIDDEN" : ""}${f.focusVisible ? "" : " NOT-focus-visible"}${f.checked != null ? " checked=" + f.checked : ""}`,
  );
  return f;
}
export const liveLog = (page) =>
  page.evaluate(() => (window.__live ?? []).map((l) => `${l.role}:${l.text}`));
export function finish(widget) {
  fs.mkdirSync(`${EV}/${widget}`, { recursive: true });
  fs.writeFileSync(
    `${EV}/${widget}/summary.json`,
    JSON.stringify(globalThis.__sums ?? [], null, 1),
  );
}
