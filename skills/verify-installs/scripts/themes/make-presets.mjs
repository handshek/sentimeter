// Usage: node make-presets.mjs  -> drives ui.shadcn.com/create over CDP (:9514) and writes presets.json (codes + options)
import { chromium, axePath } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "node:fs";
import { execFileSync } from "node:child_process";

// id, library, and the options picked on the create page. Anything omitted stays at the page default.
export const SPECS = [
  {
    id: "p01-default-nova",
    base: "radix",
    style: "Nova",
    baseColor: "Neutral",
    theme: "Neutral",
    font: "Inter",
    radius: "Default",
  },
  {
    id: "p02-vega-zinc",
    base: "radix",
    style: "Vega",
    baseColor: "Zinc",
    theme: "Blue",
    font: "Geist",
    radius: "Default",
  },
  {
    id: "p03-maia-stone",
    base: "base",
    style: "Maia",
    baseColor: "Stone",
    theme: "Amber",
    font: "Nunito Sans",
    radius: "Large",
  },
  {
    id: "p04-lyra-mauve",
    base: "radix",
    style: "Lyra",
    baseColor: "Mauve",
    theme: "Fuchsia",
    font: "JetBrains Mono",
    radius: "None",
  },
  {
    id: "p05-mira-olive",
    base: "base",
    style: "Mira",
    baseColor: "Olive",
    theme: "Lime",
    font: "Merriweather",
    radius: "Small",
  },
  {
    id: "p06-luma-mist",
    base: "radix",
    style: "Luma",
    baseColor: "Mist",
    theme: "Cyan",
    font: "Outfit",
    radius: "Large",
  },
  {
    id: "p07-sera-taupe",
    base: "base",
    style: "Sera",
    baseColor: "Taupe",
    theme: "Rose",
    font: "Playfair Display",
    radius: "None",
  },
  {
    id: "p08-rhea-neutral",
    base: "radix",
    style: "Rhea",
    baseColor: "Neutral",
    theme: "Emerald",
    font: "Geist Mono",
    radius: "Medium",
  },
  {
    id: "p09-nova-zinc",
    base: "base",
    style: "Nova",
    baseColor: "Zinc",
    theme: "Indigo",
    font: "Instrument Serif",
    radius: "Large",
    heading: "Space Grotesk",
  },
  {
    id: "p10-vega-stone",
    base: "radix",
    style: "Vega",
    baseColor: "Stone",
    theme: "Orange",
    font: "EB Garamond",
    radius: "Medium",
  },
  {
    id: "p11-maia-mauve",
    base: "base",
    style: "Maia",
    baseColor: "Mauve",
    theme: "Violet",
    font: "Noto Sans",
    radius: "None",
  },
  {
    id: "p12-lyra-olive",
    base: "radix",
    style: "Lyra",
    baseColor: "Olive",
    theme: "Red",
    font: "Space Grotesk",
    radius: "Large",
  },
];

async function pick(p, label, value) {
  const trigger = p.locator(`text="${label}"`).first();
  if (!(await trigger.isEnabled())) {
    console.log("  (control disabled by style, skipped:", label, ")");
    return;
  }
  await trigger.click();
  await p.waitForTimeout(350);
  const item = p
    .locator('[role="menuitem"],[role="option"],[role="menuitemradio"]')
    .filter({ hasText: new RegExp(`^\\s*${value}\\s*$`) })
    .first();
  await item.click();
  await p.waitForTimeout(350);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const b = await chromium.connectOverCDP(VI.cdp);
  const out = [];
  for (const s of SPECS) {
    const p = await b.contexts()[0].newPage();
    await p.setViewportSize({ width: 1440, height: 1000 });
    await p.goto("https://ui.shadcn.com/create", { waitUntil: "networkidle" });
    await p
      .getByRole("button", { name: "Get Started" })
      .click()
      .catch(() => {});
    await p.waitForTimeout(600);
    await pick(p, "Style", s.style);
    await pick(p, "Base Color", s.baseColor);
    await pick(p, "Theme", s.theme);
    if (s.heading) {
      await p.locator('text="Heading"').first().click();
      await p.waitForTimeout(350);
      await p
        .locator('[role="menuitem"],[role="option"],[role="menuitemradio"]')
        .filter({ hasText: new RegExp(`^\\s*${s.heading}\\s*$`) })
        .last()
        .click();
      await p.waitForTimeout(350);
    }
    await pick(p, "Font", s.font);
    await pick(p, "Radius", s.radius);
    await p.waitForTimeout(500);
    const txt = await p.locator("text=/--preset /").first().innerText();
    const code = txt.replace("--preset", "").trim();
    await p.screenshot({ path: `${VI.dir}/scratch/create-${s.id}.png` });
    const dec = JSON.parse(
      execFileSync(
        "npx",
        ["-y", "shadcn@latest", "preset", "decode", code, "--json"],
        { encoding: "utf8" },
      ),
    );
    console.log(s.id, code, JSON.stringify(dec));
    out.push({ ...s, code, decoded: dec });
    await p.close();
  }
  fs.writeFileSync(`${VI.dir}/presets.json`, JSON.stringify(out, null, 2));
  await b.close();
}
