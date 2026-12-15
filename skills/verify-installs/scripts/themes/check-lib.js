// Injected into every gallery page. window.__sm.run() returns every automated check for the widgets currently on screen.
window.__sm = (() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const css = (el) => getComputedStyle(el);
  function roots() {
    const cells = $$("[data-cell]");
    const portals = [...document.body.children].filter(
      (el) =>
        !el.closest("[data-gallery-root]") &&
        !el.matches(
          "script,style,next-route-announcer,nextjs-portal,[hidden]",
        ) &&
        !el.hasAttribute("data-nextjs-toast"),
    );
    portals.forEach((p) => p.setAttribute("data-scope", "portal"));
    return { cells, portals, all: [...cells, ...portals] };
  }
  function elements() {
    const r = roots();
    const set = new Set();
    r.all.forEach((root) => {
      set.add(root);
      $$("*", root).forEach((e) => set.add(e));
    });
    return [...set];
  }
  const srOnly = (el) => {
    if (el.closest(".sr-only")) return true;
    const r = el.getBoundingClientRect();
    return r.width <= 1 && r.height <= 1;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const c = css(el);
    return (
      r.width > 0 &&
      r.height > 0 &&
      c.visibility !== "hidden" &&
      c.display !== "none"
    );
  };
  const live = (el) =>
    visible(el) &&
    !srOnly(el) &&
    !el.closest(
      "[aria-hidden=true][data-radix-focus-guard],[data-base-ui-focus-guard]",
    );
  function sel(el) {
    const parts = [];
    for (
      let e = el;
      e && e.nodeType === 1 && parts.length < 4 && e !== document.body;
      e = e.parentElement
    ) {
      const slot = e.getAttribute("data-slot");
      parts.unshift(
        e.tagName.toLowerCase() + (slot ? `[${slot}]` : "") + (e.id ? "" : ""),
      );
      if (slot === "feedback" || e.hasAttribute("data-cell")) break;
    }
    return parts.join(" > ");
  }
  const txt = (el) =>
    (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);

  // --- colours: any CSS colour -> opaque sRGB triple via a probe + canvas
  const probe = document.createElement("span");
  probe.style.cssText = "position:fixed;left:-99px;top:-99px;visibility:hidden";
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const g = cv.getContext("2d", { willReadFrequently: true });
  function rgbOf(value) {
    if (!value || value === "transparent") return null;
    document.body.appendChild(probe);
    probe.style.color = "";
    probe.style.color = `rgb(from ${value} r g b / 1)`;
    let v = css(probe).color;
    if (!v || (v === "rgb(0, 0, 0)" && !/0 0 0|black|#000/.test(value))) {
      probe.style.color = value;
      v = css(probe).color;
    }
    g.clearRect(0, 0, 1, 1);
    g.fillStyle = "#000";
    g.fillStyle = v;
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    probe.remove();
    return [d[0], d[1], d[2]];
  }
  function alphaOf(value) {
    if (!value) return 0;
    if (value === "transparent") return 0;
    const m = value.match(/\/\s*([\d.]+%?)\s*\)/);
    if (m)
      return m[1].endsWith("%") ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
    const m2 = value.match(/^rgba?\(([^)]+)\)$/);
    if (m2) {
      const p = m2[1].split(/[ ,\/]+/).filter(Boolean);
      return p.length > 3 ? parseFloat(p[3]) : 1;
    }
    return 1;
  }
  const TOKENS = [
    "background",
    "foreground",
    "card",
    "card-foreground",
    "popover",
    "popover-foreground",
    "primary",
    "primary-foreground",
    "secondary",
    "secondary-foreground",
    "muted",
    "muted-foreground",
    "accent",
    "accent-foreground",
    "destructive",
    "border",
    "input",
    "ring",
    "chart-1",
    "chart-2",
    "chart-3",
    "chart-4",
    "chart-5",
    "sidebar",
    "sidebar-foreground",
    "sidebar-primary",
    "sidebar-primary-foreground",
    "sidebar-accent",
    "sidebar-accent-foreground",
    "sidebar-border",
    "sidebar-ring",
  ];
  function tokenRgb() {
    const out = [];
    for (const t of TOKENS) {
      const root = css(document.documentElement)
        .getPropertyValue(`--${t}`)
        .trim();
      if (!root) continue;
      const rgb = rgbOf(root);
      if (rgb) out.push({ name: t, rgb });
    }
    return out;
  }
  const near = (a, b, tol = 3) =>
    Math.abs(a[0] - b[0]) <= tol &&
    Math.abs(a[1] - b[1]) <= tol &&
    Math.abs(a[2] - b[2]) <= tol;

  function overflow(els) {
    const out = [];
    const vw = document.documentElement.clientWidth;
    for (const el of els) {
      if (!live(el)) continue;
      const c = css(el);
      if (c.display === "inline") continue;
      const scrolls = ["auto", "scroll"].includes(c.overflowX);
      if (
        !scrolls &&
        el.clientWidth > 0 &&
        el.scrollWidth > el.clientWidth + 1 &&
        el.tagName !== "SVG"
      )
        out.push({
          kind: "content-wider-than-box",
          el: sel(el),
          text: txt(el),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        });
    }
    $$("[data-cell]").forEach((cell) => {
      const cr = cell.getBoundingClientRect();
      for (const el of $$("*", cell)) {
        if (!live(el)) continue;
        const c = css(el);
        if (
          c.position === "fixed" ||
          el.closest("[data-slot=feedback-toast],[data-scope=portal]")
        )
          continue;
        const r = el.getBoundingClientRect();
        if (r.right > cr.right + 1 || r.left < cr.left - 1) {
          out.push({
            kind: "escapes-container",
            el: sel(el),
            text: txt(el),
            by: Math.round(Math.max(r.right - cr.right, cr.left - r.left)),
          });
          break;
        }
      }
    });
    for (const el of els) {
      if (!live(el)) continue;
      const r = el.getBoundingClientRect();
      const c = css(el);
      if (c.position === "fixed" && (r.right > vw + 1 || r.left < -1))
        out.push({
          kind: "fixed-outside-viewport",
          el: sel(el),
          text: txt(el),
          right: Math.round(r.right),
          vw,
        });
      else if (
        c.position !== "fixed" &&
        (r.right > vw + 1 || r.left < -1) &&
        !el.closest("[data-radix-popper-content-wrapper]")
      )
        out.push({
          kind: "outside-viewport",
          el: sel(el),
          text: txt(el),
          right: Math.round(r.right),
          vw,
        });
    }
    if (
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth + 1
    )
      out.push({
        kind: "page-horizontal-scroll",
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      });
    return dedupe(out, 12);
  }
  function dedupe(arr, n) {
    const seen = new Set();
    const o = [];
    for (const a of arr) {
      const k = a.kind + a.el + a.text;
      if (seen.has(k)) continue;
      seen.add(k);
      o.push(a);
      if (o.length >= n) break;
    }
    return o;
  }

  function clipped(els) {
    const out = [];
    for (const el of els) {
      if (!live(el)) continue;
      const c = css(el);
      const own = [...el.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
      if (!own) continue;
      if (c.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
        out.push({ kind: "ellipsis-truncated", el: sel(el), text: txt(el) });
      const lc = c.webkitLineClamp;
      if (lc && lc !== "none" && el.scrollHeight > el.clientHeight + 1)
        out.push({ kind: "line-clamped", el: sel(el), text: txt(el) });
      const range = document.createRange();
      range.selectNodeContents(el);
      const tr = range.getBoundingClientRect();
      if (!tr.width) continue;
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const ac = css(a);
        if (
          ["hidden", "clip"].includes(ac.overflowX) ||
          ["hidden", "clip"].includes(ac.overflowY)
        ) {
          const ar = a.getBoundingClientRect();
          if (ar.width <= 1 || ar.height <= 1) break;
          const dx = Math.max(tr.right - ar.right, ar.left - tr.left),
            dy = Math.max(tr.bottom - ar.bottom, ar.top - tr.top);
          if (
            (["hidden", "clip"].includes(ac.overflowX) && dx > 1) ||
            (["hidden", "clip"].includes(ac.overflowY) && dy > 1)
          ) {
            out.push({
              kind: "text-clipped-by-ancestor",
              el: sel(el),
              by: sel(a),
              text: txt(el),
              overX: Math.round(dx),
              overY: Math.round(dy),
            });
            break;
          }
        }
        if (a.hasAttribute("data-cell")) break;
      }
    }
    return dedupe(out, 12);
  }

  function targets(els) {
    const S =
      "button,a[href],select,textarea,[role=button],[role=radio],[role=checkbox],[role=option],[role=tab],label[data-slot=feedback-choice],label[data-slot=feedback-option],input:not(.sr-only):not([type=hidden])";
    const out = [];
    const seen = new Set();
    for (const el of els) {
      if (!el.matches(S) || !live(el) || el.disabled) continue;
      const r = el.getBoundingClientRect();
      const reaction = el.matches(
        "label[data-slot=feedback-choice],label[data-slot=feedback-option],[role=radio]",
      );
      const name = (
        el.getAttribute("aria-label") ||
        txt(el) ||
        el.querySelector("input")?.getAttribute("aria-label") ||
        el.getAttribute("placeholder") ||
        ""
      ).slice(0, 30);
      const k = sel(el) + name;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        kind: reaction
          ? "reaction"
          : el.tagName === "TEXTAREA"
            ? "field"
            : "action",
        name,
        el: sel(el),
        w: Math.round(r.width * 10) / 10,
        h: Math.round(r.height * 10) / 10,
      });
    }
    return out;
  }

  function theme(els) {
    const tokens = tokenRgb();
    const body = css(document.body);
    const norm = (f) => f.replace(/["'\s]/g, "").toLowerCase();
    const fontVar = (v) => {
      probe.style.fontFamily = `var(${v}, inherit)`;
      document.body.appendChild(probe);
      const f = css(probe).fontFamily;
      probe.remove();
      probe.style.fontFamily = "";
      return f;
    };
    const allowedFonts = new Set([
      norm(body.fontFamily),
      norm(fontVar("--font-heading")),
      norm(fontVar("--font-mono")),
      norm(fontVar("--font-sans")),
    ]);
    const radiusProbe = (v) => {
      probe.style.borderRadius = v;
      document.body.appendChild(probe);
      const r = css(probe).borderTopLeftRadius;
      probe.remove();
      probe.style.borderRadius = "";
      return parseFloat(r) || 0;
    };
    // @theme inline does not emit --radius-sm..4xl, so rebuild shadcn's scale from --radius
    const baseR = radiusProbe("var(--radius, 0px)");
    const radiusTokens = [1, 0.6, 0.8, 1, 1.4, 1.8, 2.2, 2.6].map(
      (m) => baseR * m,
    );
    const radiusOk = (v) =>
      v === 0 ||
      v >= 999 ||
      radiusTokens.some(
        (t) =>
          Math.abs(v - t) < 0.7 ||
          [1, 2, 3, 4, 6, 8].some(
            (d) =>
              Math.abs(v - Math.max(0, t - d)) < 0.7 ||
              Math.abs(v - (t + d)) < 0.7,
          ),
      );
    const offColour = [],
      offRadius = [],
      offFont = [],
      gradients = [],
      pills = [];
    let minFont = { px: 99 };
    const seenC = new Set(),
      seenR = new Set(),
      seenF = new Set();
    const colourProps = [
      ["color", true],
      ["backgroundColor", false],
      ["borderTopColor", "b"],
      ["borderBottomColor", "b"],
      ["borderLeftColor", "b"],
      ["borderRightColor", "b"],
      ["outlineColor", "o"],
    ];
    for (const el of els) {
      if (!live(el)) continue;
      const c = css(el);
      const hasText = [...el.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
      for (const [prop, kind] of colourProps) {
        if (
          prop === "color" &&
          !hasText &&
          el.tagName !== "svg" &&
          !(el instanceof SVGElement)
        )
          continue;
        if (kind === "b" && parseFloat(c[prop.replace("Color", "Width")]) === 0)
          continue;
        if (
          kind === "o" &&
          (c.outlineStyle === "none" || parseFloat(c.outlineWidth) === 0)
        )
          continue;
        const v = c[prop];
        if (alphaOf(v) === 0) continue;
        const key = prop + v;
        if (seenC.has(key)) continue;
        seenC.add(key);
        const rgb = rgbOf(v);
        if (!rgb) continue;
        if (!tokens.some((t) => near(t.rgb, rgb)))
          offColour.push({
            prop,
            value: v,
            rgb: rgb.join(","),
            el: sel(el),
            text: txt(el),
          });
      }
      if (el instanceof SVGElement)
        for (const prop of ["fill", "stroke"]) {
          const v = c[prop];
          if (!v || v === "none" || alphaOf(v) === 0) continue;
          const key = "svg" + prop + v;
          if (seenC.has(key)) continue;
          seenC.add(key);
          const rgb = rgbOf(v);
          if (rgb && !tokens.some((t) => near(t.rgb, rgb)))
            offColour.push({
              prop,
              value: v,
              rgb: rgb.join(","),
              el: sel(el),
              text: "",
            });
        }
      if (c.backgroundImage.includes("gradient("))
        gradients.push({ el: sel(el), value: c.backgroundImage.slice(0, 80) });
      const hasBox =
        alphaOf(c.backgroundColor) > 0 ||
        parseFloat(c.borderTopWidth) > 0 ||
        c.boxShadow !== "none" ||
        ["hidden", "clip"].includes(c.overflowX);
      if (hasBox)
        for (const k of [
          "borderTopLeftRadius",
          "borderTopRightRadius",
          "borderBottomLeftRadius",
          "borderBottomRightRadius",
        ]) {
          const raw = c[k];
          if (raw.endsWith("%")) continue;
          const v = parseFloat(raw);
          const key = k + raw + sel(el);
          if (seenR.has(key)) continue;
          seenR.add(key);
          if (!radiusOk(v))
            offRadius.push({ corner: k, value: raw, el: sel(el) });
          else if (v >= 999) {
            const r = el.getBoundingClientRect();
            if (r.width > 40 && r.height > 24)
              pills.push({
                el: sel(el),
                w: Math.round(r.width),
                h: Math.round(r.height),
              });
          }
        }
      if (hasText) {
        const f = norm(c.fontFamily);
        if (!allowedFonts.has(f)) {
          const k = f + el.tagName;
          if (!seenF.has(k)) {
            seenF.add(k);
            offFont.push({
              el: sel(el),
              family: c.fontFamily.slice(0, 80),
              text: txt(el),
            });
          }
        }
        const px = parseFloat(c.fontSize);
        if (px < minFont.px) minFont = { px, el: sel(el), text: txt(el) };
      }
    }
    const refRadius = (q) => {
      const e = document.querySelector(q);
      return e
        ? Math.round(parseFloat(css(e).borderTopLeftRadius) * 10) / 10
        : null;
    };
    const containerRadii = $$(
      "[data-slot=feedback],[data-slot=survey],[data-slot=feedback-toast] > div,[role=dialog]",
      document,
    )
      .filter(live)
      .map((e) => ({
        el: sel(e),
        radius: Math.round(parseFloat(css(e).borderTopLeftRadius) * 10) / 10,
      }))
      .slice(0, 4);
    return {
      hostButtonRadius: refRadius("[data-ref=button]"),
      hostFieldRadius: refRadius("[data-ref=textarea]"),
      containerRadii,
      rootRadiusVar: Math.round(baseR * 10) / 10,
      rootFontSize: css(document.documentElement).fontSize,
      dir: document.documentElement.dir || "ltr",
      bodyFont: body.fontFamily.slice(0, 80),
      bodyFontLoaded: document.fonts.check(
        `16px ${body.fontFamily.split(",")[0]}`,
      ),
      radiusTokensPx: radiusTokens.map((r) => Math.round(r * 10) / 10),
      dark: document.documentElement.classList.contains("dark"),
      offColour: offColour.slice(0, 12),
      offRadius: offRadius.slice(0, 8),
      offFont: offFont.slice(0, 8),
      gradients: gradients.slice(0, 4),
      pills: pills.slice(0, 4),
      minFont,
    };
  }

  async function axeRun() {
    const r = roots();
    const include = [];
    r.cells.forEach((c, i) => {
      c.setAttribute("data-axe", "c" + i);
      include.push([`[data-axe=c${i}]`]);
    });
    r.portals.forEach((c, i) => {
      c.setAttribute("data-axe", "p" + i);
      include.push([`[data-axe=p${i}]`]);
    });
    if (!include.length) return { contrast: [], other: [] };
    const res = await axe.run(
      { include },
      {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
        rules: { region: { enabled: false } },
        resultTypes: ["violations"],
      },
    );
    const shape = (v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 6).map((n) => ({
        target: n.target.join(" "),
        html: n.html.slice(0, 140),
        data:
          n.any[0]?.data && n.any[0].data.contrastRatio
            ? {
                ratio: n.any[0].data.contrastRatio,
                fg: n.any[0].data.fgColor,
                bg: n.any[0].data.bgColor,
                need: n.any[0].data.expectedContrastRatio,
                size: n.any[0].data.fontSize,
              }
            : undefined,
        msg: (n.any[0]?.message || n.failureSummary || "").slice(0, 160),
      })),
    });
    return {
      contrast: res.violations
        .filter((v) => v.id === "color-contrast")
        .map(shape),
      other: res.violations.filter((v) => v.id !== "color-contrast").map(shape),
    };
  }

  async function run(opts = {}) {
    const els = elements();
    const out = {
      overflow: overflow(els),
      clipped: clipped(els),
      targets: targets(els),
      theme: theme(els),
    };
    out.axe = await axeRun();
    return out;
  }
  return { run, roots };
})();
