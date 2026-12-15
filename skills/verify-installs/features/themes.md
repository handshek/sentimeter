# Themes

Real shadcn presets from `ui.shadcn.com/create`, applied with
`shadcn init --preset <code>`, plus 18 px / 13 px / RTL overlays. The widgets
should inherit each host's font, radius and colour tokens, stay usable in a
288 px container with 44 px targets, and look right in light and dark. The run
captures every widget in every state, runs automated checks, and produces a
`report.html` for a person (or a strong model) to judge.

## Sub-features

- `th-presets`: each preset (12 shipped in `presets.json`: Vega, Nova, Maia, Lyra, Mira, Luma, Sera, Rhea; Radix and Base UI; Lucide) installs all 12 registry items, type-checks and builds.
- `th-capture`: 16 widget cells (the 15 widgets plus the inline Emoji variant) x light/dark x 1280 / 390 / 288 px x idle / open / full / sent, screenshotted.
- `th-checks`: per state, overflow, clipped text, reaction-target sizes, axe (WCAG 2.2 AA), a keyboard focus-ring pixel diff, font / radius / colour against the host's tokens.
- `th-static`: a scan of the installed widget source for literal colours, fonts and radii.
- `th-overlays`: root font-size 18 px, 13 px, and `dir="rtl"` with Arabic copy on the default preset.
- `th-report`: `report.html` (widget x preset grid, lightbox) and a hand-judged `FINDINGS.md`.

## How to get to it (user POV)

- A developer opens https://ui.shadcn.com/create, picks a style, base colour, theme, font and radius, copies the `--preset <code>`, runs `shadcn init --preset <code>`, then installs Sentimeter widgets.
- A user with a large or small root font size, or an RTL language, gets the same widgets.

## Driving it with the themes harness

Preconditions: `$VI launch themes`, `eval "$($VI env themes)"`, doctor passes. `T=skills/verify-installs/scripts/themes`. The kind uses all ten ports: preset apps on `+0..+9`, overlays on `+0`.

- **Presets.** `$T/presets.json` holds the 12 codes decoded on 2026-12-15 (`id`, `code`, `base`, options). `$T/setup-all.sh` copies it to `$VI_DIR/presets.json` if absent. To mint new ones, `node $T/make-presets.mjs` drives https://ui.shadcn.com/create in the run's Chrome (add presets to `SPECS` first) and decodes each with `npx shadcn@latest preset decode <code> --json`.
- **Build the hosts.** `bash $T/setup-all.sh 3` builds one Next.js app per preset, three at a time (`setup-app.sh <id> <code> <radix|base>` does one): `shadcn init --preset --template next --base`, `shadcn add -y <12 urls>`, copy `template/page.tsx` (the gallery: `?only=<widget>`, `?w=288`, `?overlay=large|tight|rtl`), `tsc --noEmit`, `next build`. Logs: `$VI_LOGS/<id>.log`; expect `== done <id>`. Rebuild after a gallery edit: `node $T/rebuild-all.mjs`.
- **Self-test the checks.** Serve one app (`$VI serve themes --app $VI_APPS/p01-default-nova --port $VI_PORT_BASE --label p01`), then `node $T/selftest.mjs $VI_PORT_BASE`: it plants known defects and confirms `check-lib.js` reports each one. Do this before trusting a "0 findings" result.
- **Capture everything.** `node $T/run-all.mjs [--only=p01-default-nova,o3-rtl]` serves the built apps through `vi.mjs serve` (labelled by preset id), captures each variant with `capture.mjs`, and swaps ports for the last presets. One variant by hand: `node $T/capture.mjs p01-default-nova $VI_PORT_BASE [large|tight|rtl] [--widgets=a,b --vps=1280,390,c288 --modes=light,dark --merge]`. Data goes to `$VI_EVID/data/<variant>.json`, shots to `$VI_EVID/shots/<variant>/`.
- **Fill gaps.** `node $T/rerun-missing.mjs` re-captures records that are missing, errored or in the wrong colour mode (`--merge` into the existing data).
- **Analyse.** `node $T/static-scan.mjs` writes `data/static-scan.json`. `node $T/analyze.mjs [CODE] [variant]` prints failure counts by code (`OVF CLIP T44 TNARROW CTR A11Y FOC FOCWEAK FNT RAD RADHOST COL GRAD TINY ERR`) and distinct details for one code.
- **Judge.** Look at the screenshots behind every automated hit, and sample the rest (`node $T/contact-sheet.mjs out.png <cols> <cellW> <cellH> files...` tiles them; `node $T/peek.mjs <port> <widget|all> [light|dark] [width] [overlay]` screenshots one page into `scratch/`). Write the confirmed findings to `$VI_DIR/findings.json` (shape in `$T/findings.example.json`).
- **Report.** `node $T/build-report.mjs` writes thumbnails (`sips`, macOS) and `$VI_EVID/report.html`, which opens from disk with no server; `node $T/shot-report.mjs` screenshots the report as proof that it renders.

## Gotchas

- A preset rewrites `globals.css`, the layout fonts and every installed shadcn component (and swaps Radix for Base UI), so each preset gets its own app. Do not apply presets in turn to one app.
- Lyra, Luma and Sera lock the Radius control on the create page; they keep the style's radius. The radius range is covered by Maia and Nova presets.
- Preset codes carry a version letter (`b...`); a newer shadcn may reject or reinterpret old codes. Re-decode before reporting a "preset X breaks".
- Headless Chrome has classic 15 px scrollbars: "390px" has 375 px of content. Fixed-position widgets (floating, toast, selection) have no cell size; wait for `state: "attached"`.
- Dark mode is set through next-themes' stored theme plus media emulation; relying on emulation alone left some loads light. `rerun-missing.mjs` catches the wrong-mode records.
- The first `<textarea>` on a page may be the host's field; scope to `[data-slot=feedback-note]`.
- zsh does not word-split an unquoted variable; pass flags as arrays or separate arguments, or `--merge` is silently dropped.
- Radix versus Base UI behaves differently for `floating-feedback`'s Popover and Sheet triggers; compare the same widget across both before filing.
- The radius check allows a few px around the token scale; contrast is axe's, so text over images or gradients is not judged.
- React Aria and UI SDK bases, icon libraries other than Lucide, and `shadcn init --rtl` are not covered.
