# Missing or odd shadcn setups

Hosts that are not a clean `shadcn init`: no Tailwind, Tailwind without shadcn, an initialised shadcn app that lacks a dependency, a customised or older Button, Base UI instead of Radix, custom `components.json` aliases, an existing `feedback.tsx`, and Tailwind 3 with React 18. Each scenario records what the CLI said, what it wrote, whether the app type-checks and builds, and whether the widget renders and submits.

## Sub-features

- `ms-no-tailwind`: no Tailwind, no shadcn (Next, Vite): the CLI stops with a message that names the next step.
- `ms-tailwind-only`: Tailwind v4, no shadcn: installs in one run on Next; on Vite after the `@/*` alias is in `tsconfig.json` **and** `tsconfig.app.json`.
- `ms-init-deps`: shadcn initialised, deps missing: `add` pulls `textarea`, `button`, `utils`; a deleted `button.tsx` is recoverable.
- `ms-button`: custom Button without `ghost`/`sm`, or an older `forwardRef` Button without `xs`: type errors, silent footer size change.
- `ms-base-ui`: Base UI (the `init` default) rewrites `asChild` to `render`; dialog patterns open, submit, close on Escape with no console warnings.
- `ms-aliases`: non-default `components.json` aliases land files where the aliases say, and `@/shared/lib/utils` exists.
- `ms-name-clash`: a host-owned `components/ui/feedback.tsx` is not silently skipped.
- `ms-rerun`: re-running over identical files is safe; a host edit survives a plain re-run.
- `ms-tw3-react18`: Tailwind 3 + React 18: CSS builds, types check, Send keeps its fill.

## How to get to it (user POV)

- A developer with an existing project runs the docs' `shadcn add "<url>"` and either it works, it stops with a message, or it appears to work.
- The run is the same command in each prepared host; only the host differs.

## Driving it with the missing-shadcn harness

Preconditions: `$VI launch missing-shadcn`, `eval "$($VI env missing-shadcn)"`, doctor passes. `M=skills/verify-installs/scripts/missing-shadcn`, `C=skills/verify-installs/scripts/common`. Ports are `$((VI_PORT_BASE+N))`; the scenario scripts already use `+0..+9`.

- **1. No Tailwind, no shadcn.** `bash $C/make-vite.sh s1-vite none 19`; `bash $C/make-next.sh s1-next none`. In each: `bash $C/pty-add.sh $VI_APPS/s1-vite s1-vite.feedback add "$REG/feedback.json"`. Expect exit 1 with the Tailwind and/or alias message, no files written (`$C/snapshot.sh` before and after).
- **2. Tailwind v4, no shadcn.** `bash $C/make-vite.sh s2-vite v4 19`, `bash $C/make-next.sh s2-next v4`. Add the Vite alias with `node $C/vite-alias.mjs $VI_APPS/s2-vite`, then pty-add `feedback.json`, `survey.json`, `was-this-helpful.json`. Expect exit 0, four files created, `components.json` and `src/index.css` written. Then `node $M/demo.mjs $VI_APPS/s2-vite vite @/components/ui/feedback @/components/ui/survey @/components/sentimeter/blocks/was-this-helpful`, `bash $C/check.sh $VI_APPS/s2-vite s2-vite.full`, `bash $M/rebrowse.sh $VI_APPS/s2-vite $((VI_PORT_BASE+0)) s2-vite $VI_EVID/s2`.
- **3. shadcn initialised, missing deps.** `bash $M/s3-vite.sh` and `bash $M/s3-next.sh` run the whole sequence (init, add `feedback`, tree diffs, delete `button.tsx`, re-check). Scenario 3c: `floating-feedback` adds `popover.tsx` and `sheet.tsx`.
- **4. Customised Button / Base UI.** `bash $M/s4-next.sh` covers 4a (`ghost` and `sm` removed), 4b (older `forwardRef` Button), 4c (Base UI dialogs, `footer-probe.mjs` and `dialog-probe.mjs`). `node $M/footer-probe.mjs <url> <out.json>` reports each footer button's computed background, colour, size and height, which catches silent styling loss that a type check cannot see. `node $M/dialog-probe.mjs <url> <out.json>` opens "Report a problem" and "Cancel plan", submits, closes on Escape, and collects console warnings. `4c Radix control` (`init --base radix`) is not scripted.
- **5. Custom aliases.** `bash $M/s5.sh` (init, edit `components.json` aliases to `@/shared/...`, add `feedback`, expect the files under the alias paths).
- **6. Name clash and re-run.** Create `components/ui/feedback.tsx` with host code, run the `feedback.json` install, then diff the tree: the CLI says "Added" but must not skip. Re-run over identical files; edit a file and re-run plain, with `-y` non-TTY, and with `--overwrite`.
- **7. Tailwind 3 + React 18.** `bash $M/s7-vite.sh` and `bash $M/s7-next.sh` (React 18, Tailwind 3 with postcss, `init`, `feedback`, `survey`, `was-this-helpful`, typecheck, demo, build, browse, footer probe).
- **Proof.** Each script writes `$VI_EVID/s<N>-.../` (tree files and diffs, `*-browse.json`, screenshots) and `$VI_LOGS/*.log`. Cross-check against the CLI exit code: a scenario passes only if the tree diff, `tsc`, the build and `browse.mjs` agree.

## Gotchas

- `shadcn add` without `components.json` and with stdin closed exits 0 and writes nothing, even with `-y`. Use `pty-add.sh` to see what a person sees; use `new-host.sh` (`init -d`) for non-interactive runs. Pass registry URLs as separate arguments: zsh does not word-split a string variable.
- Vite template: shadcn's alias check reads `tsconfig.json`, but `tsc -b` checks `tsconfig.app.json`; both need `"paths": {"@/*": ["./src/*"]}` (`vite-alias.mjs` adds both plus the Vite alias). Do not add `baseUrl`: TypeScript 7 rejects it (TS5102).
- On Tailwind 3 the CLI writes CSS that builds only on Tailwind 4, and the install still reports success; check the build.
- A custom Button without `ghost`/`sm` fails `tsc` loudly but is silent when types are skipped; footer buttons shrink (22 px vs 28 px).
- Base UI: the CLI rewrites `asChild` to `render` at most sites, and leaves stray whitespace; `floating-feedback` passes a variable and is not rewritten for Popover and Sheet (see `a11y` and `themes`).
- `-y` flips the overwrite prompt; a non-TTY run leaves host edits alone with exit 0.
- The `ptyrun.py` runner answers `Proceed?` with `y` and presses Enter after 4 s of silence; pass `--answer 'REGEX=>REPLY'` for other prompts.
- Only bun (Vite) and npm (Next) are exercised, not pnpm or yarn.
