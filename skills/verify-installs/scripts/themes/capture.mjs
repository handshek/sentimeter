// Usage: node capture.mjs <variantId> <port> [overlay=large|tight|rtl] [--widgets=a,b] [--vps=1280,390,c288] [--modes=light,dark]
// Loads each widget in the gallery app on <port>, in every viewport x colour mode, walks idle -> open -> full -> sent,
// screenshots each state, runs check-lib.js + a keyboard focus-ring pixel check, and writes $VI_EVID/data/<variantId>.json
import { chromium, axePath } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "node:fs";
import path from "node:path";
import { PNG } from "../lib/pw.mjs";

const [variant, port, overlayArg] = process.argv.slice(2);
const overlay = overlayArg && !overlayArg.startsWith("--") ? overlayArg : "";
const flag = (n, d) =>
  (process.argv.find((a) => a.startsWith(`--${n}=`)) || "")
    .split("=")[1]
    ?.split(",") || d;
const ROOT = VI.dir;
const OUT = `${ROOT}/evidence`;
const WIDGETS = [
  "emoji-feedback",
  "emoji-inline",
  "like-dislike",
  "star-rating",
  "nps",
  "survey",
  "feedback-form",
  "response-feedback",
  "toast-feedback",
  "selection-feedback",
  "floating-feedback",
  "report-problem",
  "error-feedback",
  "was-this-helpful",
  "after-task-rating",
  "cancel-flow-survey",
];
const widgets = flag("widgets", WIDGETS);
const VPS = {
  1280: { vw: 1280, vh: 760, w: null },
  390: { vw: 390, vh: 800, w: null },
  c288: { vw: 1280, vh: 760, w: 288 },
};
const vps = flag("vps", Object.keys(VPS));
const modes = flag("modes", ["light", "dark"]);
const NOTE = "Slow to load, and the layout jumped around while I was reading.";
const FIXED_OPEN = new Set([
  "floating-feedback",
  "toast-feedback",
  "selection-feedback",
  "report-problem",
  "cancel-flow-survey",
]);

const libPath = `${import.meta.dirname}/check-lib.js`;
const browser = await chromium.connectOverCDP(VI.cdp);
const results = [];
const consoleSeen = new Map();
fs.mkdirSync(`${OUT}/data`, { recursive: true });

const wait = (p, ms = 650) => p.waitForTimeout(ms);
const cell = (p) => p.locator("[data-cell]");
const choice = (p, i) =>
  p.locator("[data-slot=feedback-choice]:visible").nth(i);
const NOTEQ = "textarea[data-slot=feedback-note]:visible";
async function fillNote(p) {
  const n = p.locator(NOTEQ).first();
  await n.click({ timeout: 3000 });
  await n.fill(NOTE);
}
async function clickSend(p) {
  await p.locator("[data-slot=feedback-send]").first().click({ timeout: 3000 });
}

// widget -> ordered steps; each step moves the widget to a new state
const STEPS = {
  "emoji-feedback": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "emoji-inline": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "like-dislike": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "star-rating": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  nps: [
    ["open", (p) => choice(p, 3).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  survey: [
    ["open", (p) => choice(p, 1).click()],
    [
      "full",
      async (p) => {
        await p.getByRole("button", { name: /next|التالي/i }).click();
        await wait(p, 600);
        await choice(p, 2).click();
        await wait(p, 300);
        await p.getByRole("button", { name: /next|التالي/i }).click();
        await wait(p, 600);
        await p.locator("[data-slot=feedback-option]:visible").nth(0).click();
        await p.locator("[data-slot=feedback-option]:visible").nth(1).click();
      },
    ],
    [
      "sent",
      async (p) => {
        await p.getByRole("button", { name: /next|التالي/i }).click();
        await wait(p, 600);
        await choice(p, 1).click();
        await fillNote(p);
        await p.getByRole("button", { name: /finish|إنهاء/i }).click();
      },
    ],
  ],
  "feedback-form": [
    ["open", (p) => choice(p, 0).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "response-feedback": [
    ["open", (p) => choice(p, 1).click()],
    [
      "full",
      async (p) => {
        await p.locator("[data-slot=feedback-option]:visible").first().click();
        await fillNote(p);
      },
    ],
    ["sent", clickSend],
  ],
  "toast-feedback": [
    [
      "open",
      (p) => p.getByRole("button", { name: /simulate|محاكاة/i }).click(),
    ],
    [
      "full",
      async (p) => {
        await p.locator("[data-slot=feedback-toast] button").first().click();
        await wait(p, 500);
        await choice(p, 0)
          .click({ timeout: 3000 })
          .catch(() => {});
        await fillNote(p);
      },
    ],
    ["sent", clickSend],
  ],
  "selection-feedback": [
    [
      "open",
      (p) =>
        p.evaluate(() => {
          const t = document.querySelector("[data-testid=sel-text]").firstChild;
          const r = document.createRange();
          r.setStart(t, 5);
          r.setEnd(t, 62);
          const s = getSelection();
          s.removeAllRanges();
          s.addRange(r);
        }),
    ],
    [
      "full",
      async (p) => {
        await p.locator("[role=toolbar] button").first().click();
        await wait(p, 500);
        await fillNote(p);
      },
    ],
    ["sent", clickSend],
  ],
  "floating-feedback": [
    ["open", (p) => p.locator("[data-cell] button:visible").first().click()],
    [
      "full",
      async (p) => {
        await choice(p, 0).click();
        await fillNote(p);
      },
    ],
    [
      "sent",
      async (p) => {
        // the keyboard walk in "full" tabs out of the non-modal popover and closes it; reopen if so
        if (!(await p.locator("[data-slot=feedback-send]:visible").count())) {
          await p.locator("[data-cell] button:visible").first().click();
          await wait(p, 600);
          await choice(p, 0).click();
          await fillNote(p);
        }
        await clickSend(p);
      },
    ],
  ],
  "report-problem": [
    ["open", (p) => p.locator("[data-cell] button:visible").first().click()],
    [
      "full",
      async (p) => {
        await choice(p, 0).click();
        await fillNote(p);
      },
    ],
    ["sent", clickSend],
  ],
  "error-feedback": [
    ["open", (p) => p.locator(NOTEQ).first().fill(NOTE)],
    ["sent", clickSend],
  ],
  "was-this-helpful": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "after-task-rating": [
    ["open", (p) => choice(p, 1).click()],
    ["full", fillNote],
    ["sent", clickSend],
  ],
  "cancel-flow-survey": [
    ["open", (p) => p.locator("[data-cell] button:visible").first().click()],
    [
      "full",
      async (p) => {
        await p.locator("[data-slot=feedback-option]:visible").first().click();
        await fillNote(p);
      },
    ],
    ["sent", (p) => p.locator("[data-slot=feedback-send]").first().click()],
  ],
};

function pngDiff(a, b) {
  const A = PNG.sync.read(a),
    B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height)
    return { changed: -1, maxContrast: 0 };
  const lum = (r, g, bl) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
  };
  let changed = 0,
    max = 1;
  for (let i = 0; i < A.data.length; i += 4) {
    const d =
      Math.abs(A.data[i] - B.data[i]) +
      Math.abs(A.data[i + 1] - B.data[i + 1]) +
      Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d > 30) {
      changed++;
      const l1 = lum(A.data[i], A.data[i + 1], A.data[i + 2]),
        l2 = lum(B.data[i], B.data[i + 1], B.data[i + 2]);
      max = Math.max(
        max,
        (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05),
      );
    }
  }
  return { changed, maxContrast: Math.round(max * 100) / 100 };
}

async function focusWalk(p, maxStops, shotBase) {
  const stops = [];
  await p.evaluate(() => {
    document.activeElement?.blur?.();
  });
  for (let i = 0; i < maxStops; i++) {
    await p.keyboard.press("Tab");
    await p.waitForTimeout(250);
    const info = await p.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const inScope =
        !!a.closest(
          "[data-cell],[data-scope=portal],body > div:not([data-gallery-root])",
        ) && !a.closest("next-route-announcer");
      const r = a.getBoundingClientRect();
      const c = getComputedStyle(a);
      const lab = a.closest("label");
      const lr = lab ? lab.getBoundingClientRect() : null;
      const rr = lr && a.matches(".sr-only") ? lr : r;
      return {
        inScope,
        tag: a.tagName.toLowerCase(),
        name: (
          a.getAttribute("aria-label") ||
          a.textContent ||
          a.getAttribute("placeholder") ||
          a.getAttribute("type") ||
          ""
        )
          .trim()
          .slice(0, 30),
        rect: { x: rr.x, y: rr.y, w: rr.width, h: rr.height },
        outline: `${c.outlineStyle} ${c.outlineWidth}`,
        boxShadow: c.boxShadow.slice(0, 90),
      };
    });
    if (!info || !info.inScope) break;
    const pad = 8;
    const vp = p.viewportSize();
    const x = Math.max(0, Math.floor(info.rect.x - pad)),
      y = Math.max(0, Math.floor(info.rect.y - pad));
    const w = Math.min(vp.width - x, Math.ceil(info.rect.w + pad * 2)),
      h = Math.min(vp.height - y, Math.ceil(info.rect.h + pad * 2));
    if (w < 4 || h < 4) {
      stops.push({ ...info, skipped: "offscreen" });
      continue;
    }
    const clip = { x, y, width: w, height: h };
    const focused = await p.screenshot({ clip });
    await p.evaluate(() => document.activeElement.blur());
    await p.waitForTimeout(150);
    const blurred = await p.screenshot({ clip });
    const diff = pngDiff(focused, blurred);
    const rec = {
      tag: info.tag,
      name: info.name,
      w: Math.round(info.rect.w),
      h: Math.round(info.rect.h),
      outline: info.outline,
      boxShadow: info.boxShadow,
      ...diff,
    };
    if (diff.changed < 25) {
      fs.writeFileSync(`${shotBase}__focus${i}.png`, focused);
      rec.shot = path.relative(OUT, `${shotBase}__focus${i}.png`);
    }
    stops.push(rec);
    // refocus so that Tab continues from this element
    await p.evaluate(() => {});
  }
  return stops;
}

async function boxShot(p, file, widget, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // bounding box of the widget: its cell plus any portal content (popover, dialog, sheet, toast), ignoring full-screen backdrops
  const box = await p.evaluate(() => {
    const vw = innerWidth,
      vh = innerHeight;
    let l = 1e9,
      t = 1e9,
      r = -1e9,
      b = -1e9,
      fixed = false;
    const roots = [
      ...document.querySelectorAll("[data-cell]"),
      ...[...document.body.children].filter(
        (e) =>
          !e.closest("[data-gallery-root]") &&
          !e.matches("script,style,next-route-announcer,nextjs-portal"),
      ),
    ];
    for (const root of roots)
      for (const el of [root, ...root.querySelectorAll("*")]) {
        const q = el.getBoundingClientRect();
        if (
          q.width < 1 ||
          q.height < 1 ||
          el.closest(".sr-only") ||
          el.matches("[data-radix-focus-guard],[data-base-ui-focus-guard]")
        )
          continue;
        if (q.width >= vw * 0.9 && q.height >= vh * 0.9) continue;
        if (
          getComputedStyle(el).position === "fixed" ||
          el.closest("[data-scope=portal],[data-radix-popper-content-wrapper]")
        )
          fixed = true;
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        r = Math.max(r, q.right);
        b = Math.max(b, q.bottom);
      }
    return l > r
      ? null
      : {
          l,
          t,
          r,
          b,
          fixed,
          sx: scrollX,
          sy: scrollY,
          W: document.documentElement.scrollWidth,
          H: document.documentElement.scrollHeight,
          vw,
          vh,
        };
  });
  if (!box) {
    await p.screenshot({ path: file });
    return;
  }
  const pad = 14;
  if (box.fixed) {
    const x = Math.max(0, Math.floor(box.l - pad)),
      y = Math.max(0, Math.floor(box.t - pad));
    await p.screenshot({
      path: file,
      clip: {
        x,
        y,
        width: Math.max(
          8,
          Math.min(box.vw - x, Math.ceil(box.r - box.l + pad * 2)),
        ),
        height: Math.max(
          8,
          Math.min(box.vh - y, Math.ceil(box.b - box.t + pad * 2)),
        ),
      },
    });
    return;
  }
  const x = Math.max(0, box.l + box.sx - pad),
    y = Math.max(0, box.t + box.sy - pad);
  await p.screenshot({
    path: file,
    fullPage: true,
    clip: {
      x,
      y,
      width: Math.min(box.W - x, box.r - box.l + pad * 2),
      height: Math.min(box.H - y, box.b - box.t + pad * 2),
    },
  });
}

for (const mode of modes)
  for (const vpName of vps) {
    const vp = VPS[vpName];
    const ctx = await browser.newContext({
      viewport: { width: vp.vw, height: vp.vh },
      colorScheme: mode,
      deviceScaleFactor: 1,
      hasTouch: vpName === "390",
      isMobile: false,
    });
    await ctx.addInitScript({ path: axePath });
    await ctx.addInitScript({ path: libPath });
    // pin the host's theme choice (next-themes reads localStorage.theme) so dark mode never depends on media-emulation timing
    await ctx.addInitScript((m) => {
      try {
        localStorage.setItem("theme", m);
      } catch {}
    }, mode);
    // gallery overview shots
    if (vpName !== "c288") {
      const p = await ctx.newPage();
      await p.emulateMedia({ colorScheme: mode });
      const q = new URLSearchParams();
      if (overlay) q.set("overlay", overlay);
      await p.goto(`http://127.0.0.1:${port}/?${q}`, {
        waitUntil: "networkidle",
      });
      await wait(p, 900);
      const f = `${OUT}/shots/${variant}/gallery__${vpName}__${mode}.png`;
      fs.mkdirSync(path.dirname(f), { recursive: true });
      await p.screenshot({ path: f, fullPage: true });
      await p.close();
    }
    for (const widget of widgets) {
      const p = await ctx.newPage();
      p.on("console", (m) => {
        if (["error", "warning"].includes(m.type())) {
          const k = `${m.type()}: ${m.text().slice(0, 220)}`;
          consoleSeen.set(k, (consoleSeen.get(k) || new Set()).add(widget));
        }
      });
      p.on("pageerror", (e) => {
        const k = `pageerror: ${String(e.message).slice(0, 220)}`;
        consoleSeen.set(k, (consoleSeen.get(k) || new Set()).add(widget));
      });
      const q = new URLSearchParams({ only: widget });
      if (vp.w) q.set("w", String(vp.w));
      if (overlay) q.set("overlay", overlay);
      const base = `${OUT}/shots/${variant}/${widget}__${vpName}__${mode}`;
      const record = (state, extra) =>
        results.push({
          variant,
          widget,
          vp: vpName,
          mode,
          state,
          shot: `shots/${variant}/${widget}__${vpName}__${mode}__${state}.png`,
          ...extra,
        });
      try {
        await p.emulateMedia({ colorScheme: mode });
        await p.goto(`http://127.0.0.1:${port}/?${q}`, {
          waitUntil: "networkidle",
        });
        await p.waitForSelector("[data-cell]", {
          state: "attached",
          timeout: 8000,
        });
        await wait(p, 700);
        let dark = await p.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        );
        for (let tries = 0; dark !== (mode === "dark") && tries < 3; tries++) {
          await p.reload({ waitUntil: "networkidle" });
          await p.waitForSelector("[data-cell]", { state: "attached" });
          await wait(p, 700);
          dark = await p.evaluate(() =>
            document.documentElement.classList.contains("dark"),
          );
        }
        if (dark !== (mode === "dark"))
          console.log(
            `!! ${variant} ${widget} ${vpName} ${mode}: html.dark=${dark}`,
          );
        // idle
        let checks = await p.evaluate(() => window.__sm.run());
        await boxShot(p, `${base}__idle.png`, widget, "idle");
        const focusIdle =
          vpName === "390" ? [] : await focusWalk(p, 1, `${base}__idle`);
        record("idle", { checks, focus: focusIdle });
        // steps
        for (const [state, fn] of STEPS[widget]) {
          try {
            await p.evaluate(() => document.activeElement?.blur?.());
            await fn(p);
            await wait(p, state === "sent" ? 450 : 750);
            checks = await p.evaluate(() => window.__sm.run());
            await boxShot(p, `${base}__${state}.png`, widget, state);
            const focus =
              (state === "full" ||
                (state === "open" &&
                  !STEPS[widget].some((s) => s[0] === "full"))) &&
              vpName !== "390"
                ? await focusWalk(p, 7, `${base}__${state}`)
                : [];
            record(state, { checks, focus });
          } catch (e) {
            record(state, {
              actionError: String(e.message).split("\n")[0].slice(0, 200),
            });
            console.log(
              `-- ${variant} ${widget} ${vpName} ${mode} ${state}: ${String(e.message).split("\n")[0].slice(0, 120)}`,
            );
            break;
          }
        }
      } catch (e) {
        record("idle", {
          actionError: `load: ${String(e.message).split("\n")[0].slice(0, 200)}`,
        });
      }
      await p.close();
    }
    await ctx.close();
    let all = results,
      cons = [...consoleSeen].map(([m, s]) => ({
        message: m,
        widgets: [...s],
      }));
    const prev = `${OUT}/data/${variant}.json`;
    if (process.argv.includes("--merge") && fs.existsSync(prev)) {
      const old = JSON.parse(fs.readFileSync(prev, "utf8"));
      const redone = new Set(
        results.map((r) => `${r.widget}|${r.vp}|${r.mode}`),
      );
      all = [
        ...old.results.filter(
          (r) => !redone.has(`${r.widget}|${r.vp}|${r.mode}`),
        ),
        ...results,
      ];
      cons = [
        ...old.console.filter(
          (c) => !c.widgets.every((w) => widgets.includes(w)),
        ),
        ...cons,
      ];
    }
    fs.writeFileSync(
      prev,
      JSON.stringify({ variant, port, overlay, results: all, console: cons }),
    );
    console.log(
      `${variant} ${vpName} ${mode} done (${results.length} records)`,
    );
  }
await browser.close();
