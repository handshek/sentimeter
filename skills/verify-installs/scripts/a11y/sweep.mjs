// Usage: node sweep.mjs <mode> [widget,widget,...]   mode = default | dark | forced | reduced | phone390 | zoom200
//  Per widget: reach a rich state with real keys, snapshot (axe+AX+png), measure focus ring on every Tab stop (screenshot diff),
//  horizontal overflow / clipped controls, and every CSS animation/transition that ran (to compare reduced vs default).
import {
  browser,
  open,
  key,
  type,
  snap,
  focusInfo,
  ringDiff,
  setFail,
  clearLog,
  tabTo,
  L,
  F,
  finish,
  EV,
} from "./lib.mjs";
import fs from "node:fs";
const mode = process.argv[2] ?? "default";
const ALL = [
  "emoji",
  "emoji-inline",
  "thumbs",
  "stars",
  "nps",
  "survey",
  "feedback-form",
  "response",
  "toast",
  "selection",
  "floating",
  "report",
  "error-page",
  "helpful",
  "after-task",
  "cancel",
];
const only = process.argv[3]?.split(",") ?? ALL;
const opts = {
  default: {},
  dark: { colorScheme: "dark" },
  forced: { forcedColors: "active" },
  reduced: { reducedMotion: "reduce" },
  phone390: { viewport: { width: 390, height: 844 } },
  zoom200: { viewport: { width: 195, height: 422 }, deviceScaleFactor: 2 },
}[mode];
const firstRadio = async (p) => {
  for (let i = 0; i < 6; i++) {
    const f = await focusInfo(p);
    if (f.type === "radio" || f.type === "checkbox") return;
    await key(p, "Tab");
  }
};
const setups = {
  core: async (p) => {
    await firstRadio(p);
    await key(p, "ArrowRight", 2);
    await p.waitForTimeout(400);
  },
  survey: async (p) => {
    await firstRadio(p);
    await key(p, "ArrowRight", 2);
    await p.waitForTimeout(400);
  },
  "feedback-form": async (p) => {
    await firstRadio(p);
    await key(p, "ArrowRight");
    await p.waitForTimeout(400);
  },
  response: async (p) => {
    await firstRadio(p);
    await key(p, "ArrowRight");
    await key(p, "Enter");
    await p.waitForTimeout(600);
  },
  toast: async (p) => {
    await tabTo(p, /Simulate/);
    await key(p, "Enter");
    await p.waitForTimeout(400);
    await tabTo(p, /Tell us/, { back: true, max: 4 });
    await key(p, "Enter");
    await p.waitForTimeout(600);
  },
  selection: async (p) => {
    await p.evaluate(() => {
      document
        .querySelector("[tabindex='-1']:not(main)")
        ?.focus({ preventScroll: true });
      const t = document.querySelector("article p").firstChild;
      getSelection().collapse(t, 0);
    });
    for (let i = 0; i < 12; i++) await p.keyboard.press("Shift+ArrowRight");
    await p.waitForTimeout(400);
    await key(p, "Tab");
    await key(p, "Enter");
    await p.waitForTimeout(600);
  },
  floating: async (p) => {
    await tabTo(p, /^Feedback$/);
    await key(p, "Enter");
    await p.waitForTimeout(700);
    await firstRadio(p);
    await key(p, "ArrowRight");
    await p.waitForTimeout(400);
  },
  report: async (p) => {
    await tabTo(p, /Report a problem/);
    await key(p, "Enter");
    await p.waitForTimeout(700);
    await firstRadio(p);
    await key(p, "ArrowRight");
    await p.waitForTimeout(400);
  },
  cancel: async (p) => {
    await tabTo(p, /^Cancel plan$/);
    await key(p, "Enter");
    await p.waitForTimeout(700);
    await firstRadio(p);
    await key(p, "ArrowRight");
    await p.waitForTimeout(400);
  },
  "error-page": async (p) => {
    await tabTo(p, /What were you/);
    await type(p, "note");
    await p.waitForTimeout(300);
  },
};
const setupFor = (w) =>
  setups[w] ?? (["survey"].includes(w) ? setups.survey : setups.core);
const br = await browser();
await setFail(false);
const report = {};
for (const w of only) {
  const { ctx, page } = await open(br, w, opts);
  await page.evaluate(() => {
    window.__anims = {};
    const tick = () => {
      for (const a of document.getAnimations()) {
        const e = a.effect;
        const t = e?.target;
        const props = e
          ?.getKeyframes?.()
          .flatMap((k) => Object.keys(k))
          .filter(
            (k) =>
              !["offset", "easing", "composite", "computedOffset"].includes(k),
          );
        const k = `${a.constructor.name}|${a.transitionProperty ?? a.animationName ?? ""}|${[...new Set(props)].join(",")}|${Math.round(e?.getTiming?.().duration ?? 0)}ms|${t?.tagName?.toLowerCase()}${t?.getAttribute?.("data-slot") ? "[" + t.getAttribute("data-slot") + "]" : ""}`;
        window.__anims[k] = (window.__anims[k] || 0) + 1;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  try {
    await setupFor(w)(page);
  } catch (e) {
    L(w, "SETUP ERROR", e.message);
  }
  globalThis.__sums = [];
  await snap(page, w, `mode-${mode}-rich`);
  const rings = [];
  for (let i = 0; i < 10; i++) {
    const f = await focusInfo(page);
    if (f.lost) {
      break;
    }
    const d = await ringDiff(
      page,
      w,
      `${mode}-${i}-${(f.name || f.tag).replace(/\W+/g, "_")}`,
    );
    rings.push({
      i,
      tag: f.tag,
      name: f.name,
      diff: d == null ? null : +d.toFixed(3),
      outline: f.outline,
      shadow: (f.shadow || "").slice(0, 60),
    });
    await key(page, "Tab");
  }
  const geom = await page.evaluate(() => {
    const vw = innerWidth;
    const out = {
      vw,
      scrollW: document.documentElement.scrollWidth,
      hscroll: document.documentElement.scrollWidth > vw + 1,
      clipped: [],
    };
    for (const e of document.querySelectorAll(
      "#main button,#main input,#main textarea,#main label,[role=dialog] button,[role=dialog] textarea,[role=dialog] label,[data-slot=feedback-toast] button,[role=toolbar] button,[data-slot=popover-content] *,[data-slot=sheet-content] button",
    )) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (e.tagName === "INPUT" && r.width <= 1) continue;
      if (r.right > vw + 1 || r.left < -1)
        out.clipped.push(
          `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute("aria-label") || "").slice(0, 25)}" L${Math.round(r.left)} R${Math.round(r.right)}`,
        );
    }
    out.clipped = out.clipped.slice(0, 8);
    return out;
  });
  const anims = await page.evaluate(() => window.__anims);
  report[w] = { rings, geom, anims, events: page.__events };
  const bad = rings.filter((r) => r.diff !== null && r.diff < 0.02);
  console.log(
    `${mode.padEnd(8)} ${w.padEnd(14)} rings=${rings.length} weak=${bad.map((r) => r.name).join("|") || "none"} hscroll=${geom.hscroll}(${geom.scrollW}/${geom.vw}) clipped=${geom.clipped.length} anims=${Object.keys(anims).length}`,
  );
  await ctx.close();
}
fs.mkdirSync(`${EV}/sweeps`, { recursive: true });
fs.writeFileSync(`${EV}/sweeps/${mode}.json`, JSON.stringify(report, null, 1));
await br.close();
