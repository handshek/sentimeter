// Turns one capture record's raw checks into failure entries: { code, label, detail }
export const CODES = {
  OVF: "Horizontal overflow",
  CLIP: "Clipped or truncated text",
  T44: "Reaction target under 44px tall",
  TNARROW: "Reaction target under 24px wide",
  CTR: "axe colour-contrast violation",
  A11Y: "Other axe violation",
  FOC: "No visible keyboard focus indicator",
  FOCWEAK: "Focus indicator under 3:1 against its surround",
  FNT: "Text not using the host font",
  RAD: "Radius off the host scale",
  RADHOST: "Widget corners disagree with the host's own Button/Textarea",
  COL: "Colour that is not a host theme token",
  GRAD: "Gradient background",
  TINY: "Text under 11px",
  ERR: "Interaction or load error",
};

export function derive(rec, opts = {}) {
  const out = [];
  if (rec.actionError) {
    out.push({ code: "ERR", detail: rec.actionError });
    return out;
  }
  const c = rec.checks;
  if (!c) return out;
  for (const o of c.overflow) {
    // the floating pill is position:fixed on the button, so its svg child looks like it escapes the (empty) cell
    if (rec.widget === "floating-feedback" && o.kind === "escapes-container")
      continue;
    // the sr-only radio input inside each choice label inflates its scrollWidth by a few px; not visible overflow
    if (
      o.kind === "content-wider-than-box" &&
      /label\[feedback-(choice|option)\]$/.test(o.el) &&
      o.scrollWidth - o.clientWidth < 8
    )
      continue;
    out.push({
      code: "OVF",
      detail: `${o.kind}: ${o.el}${o.text ? ` "${o.text}"` : ""}${o.by ? ` by ${o.by}px` : ""}${o.scrollWidth ? ` (${o.scrollWidth}>${o.clientWidth})` : ""}`,
    });
  }
  for (const o of c.clipped)
    out.push({
      code: "CLIP",
      detail: `${o.kind}: "${o.text}" in ${o.el}${o.by ? ` clipped by ${o.by}` : ""}${o.overX != null ? ` (x ${o.overX}px, y ${o.overY}px)` : ""}`,
    });
  const reaction = c.targets.filter((t) => t.kind === "reaction");
  const short = reaction.filter((t) => t.h < 44 - 0.5);
  if (short.length)
    out.push({
      code: "T44",
      detail: `${short.length} target(s), e.g. "${short[0].name}" ${short[0].w}x${short[0].h}px (min h ${Math.min(...short.map((t) => t.h))})`,
    });
  const narrow = reaction.filter((t) => t.w < 24);
  if (narrow.length)
    out.push({
      code: "TNARROW",
      detail: `${narrow.length} target(s), e.g. "${narrow[0].name}" ${narrow[0].w}x${narrow[0].h}px`,
    });
  for (const v of c.axe.contrast)
    out.push({
      code: "CTR",
      detail: `${v.nodes.length} node(s): ${v.nodes
        .slice(0, 3)
        .map(
          (n) =>
            `${n.data ? `${n.data.ratio}:1 (need ${n.data.need}) fg ${n.data.fg} on ${n.data.bg}` : n.msg} [${n.html.slice(0, 60)}]`,
        )
        .join(" | ")}`,
    });
  for (const v of c.axe.other)
    out.push({
      code: "A11Y",
      detail: `${v.id} (${v.impact}): ${v.nodes[0]?.html?.slice(0, 90)}`,
    });
  for (const f of rec.focus || []) {
    if (f.skipped) continue;
    if (f.changed >= 0 && f.changed < 25)
      out.push({
        code: "FOC",
        detail: `${f.tag} "${f.name}": ${f.changed}px changed on focus (outline ${f.outline}; shadow ${f.boxShadow})`,
        shot: f.shot,
      });
    else if (f.maxContrast < 3)
      out.push({
        code: "FOCWEAK",
        detail: `${f.tag} "${f.name}": strongest ring pixel ${f.maxContrast}:1 vs surround`,
      });
  }
  const t = c.theme;
  if (t.offFont.length)
    out.push({
      code: "FNT",
      detail:
        t.offFont
          .map((f) => `${f.el} "${f.text}" uses ${f.family}`)
          .join(" | ") + ` (body: ${t.bodyFont})`,
    });
  if (!t.bodyFontLoaded)
    out.push({ code: "FNT", detail: `body font not loaded: ${t.bodyFont}` });
  if (t.offRadius.length)
    out.push({
      code: "RAD",
      detail:
        t.offRadius.map((r) => `${r.el} ${r.corner} ${r.value}`).join(" | ") +
        ` (--radius ${t.rootRadiusVar}px)`,
    });
  const host = t.hostButtonRadius,
    cont = (t.containerRadii || [])
      .filter((r) => /^div\[(feedback|survey)\]$/.test(r.el))
      .map((r) => r.radius);
  if (host != null && cont.length) {
    // only a square host with rounded widget cards is a real mismatch; sheets and dialogs legitimately square their own edge
    const mismatch = host === 0 && cont.some((r) => r > 2);
    if (mismatch)
      out.push({
        code: "RADHOST",
        detail: `host Button radius ${host}px, field ${t.hostFieldRadius}px, but widget containers ${cont.join("/")}px`,
      });
  }
  // the confirmation check uses var(--success, green): documented fallback, reported once as a nit rather than per cell
  for (const o of t.offColour.filter(
    (x) => !/feedback-thanks|survey-thanks|overlay/.test(x.el),
  ))
    out.push({
      code: "COL",
      detail: `${o.prop} ${o.value} (rgb ${o.rgb}) on ${o.el}`,
      rgb: o.rgb,
    });
  for (const g of t.gradients)
    out.push({ code: "GRAD", detail: `${g.el}: ${g.value}` });
  if (t.minFont.px < 11)
    out.push({
      code: "TINY",
      detail: `${t.minFont.px}px "${t.minFont.text}" in ${t.minFont.el}`,
    });
  return out;
}
