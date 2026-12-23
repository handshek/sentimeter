# Docs-only install

An agent that may read only the docs (the site, `/llms.txt` and the Markdown
copies of each page) installs every widget into fresh apps, wires a saving
`submit` handler as the docs show it, and proves each widget renders, sends and
matches the documented payload. It finds where the docs, the CLI output and the
installed code disagree.

## Sub-features

- `docs-index`: `/llms.txt` lists every widget and pattern with a Markdown link; each link returns `200`.
- `docs-install`: the documented `shadcn add "<url>"` for each of the 12 items exits 0 in all three hosts.
- `docs-compile`: the docs' "Your backend" snippets, pasted unchanged, type-check and build (`tsc`, `next build` / `vite build`).
- `docs-flow`: pick, note and send works for each of the 15 widgets (`flows.mjs`), and the received payload matches the documented shape.
- `docs-old-host`: on Next 14 + Tailwind 3 + React 18 the install either works or the docs say what the host needs.
- `docs-error-digest`: the Error page note carries the Next.js `digest` after a server-side throw.

## How to get to it (user POV)

- A developer opens the docs, reads a widget page (or its Markdown copy, or an agent reads `/llms.txt`), runs the printed `bunx shadcn@latest add "<url>"`, and pastes the "Your backend" snippet.
- The install commands only show on a site built with `INSTALL_COMMANDS=live`.

## Driving it with the docs-only harness

Preconditions:

- Docs site up with commands unlocked, from the repo root:
  `INSTALL_COMMANDS=live skills/verify-sentimeter/scripts/sv.ts launch` (site on `:3107`, takes 10-60 s). Stop it with `skills/verify-sentimeter/scripts/sv.ts stop` when done.
- `$VI launch docs-only`, `eval "$($VI env docs-only)"`, `$VI doctor docs-only`.

Steps (`D=skills/verify-installs/scripts/docs-only`, `C=skills/verify-installs/scripts/common`):

- **Snapshot the docs.** `bash $D/fetch-docs.sh http://127.0.0.1:3107` writes `llms.txt` (links rewritten to the local site) and one Markdown file per widget into `$VI_DIR/docs`. A docs-only agent is told: read `$VI_DIR/docs`, the site on `:3107`, the shadcn and npm docs, and the CLI's own output. Nothing else. Expect `files in .../docs: 18` (llms.txt, Introduction, Getting Started and the 15 widget and pattern pages, all from `/markdown` routes).
- **Host A, Next latest (npm).** `bash $C/new-host.sh next-latest next none` (`init -d`, Base UI), then `bash $D/install-all.sh $VI_APPS/next-latest npx`. Each item prints `exit=0`; logs are `$VI_LOGS/next-latest-install-<item>.log`.
- **Host B, Vite (bun).** `bash $C/new-host.sh vite-app vite none`, then `bash $D/install-all.sh $VI_APPS/vite-app bunx`.
- **Host C, Next 14 + Tailwind 3 + React 18.** `VI_NEXT=14 VI_SHADCN_INIT=2.3.0 bash $C/new-host.sh next-old next none`, then `bash $D/install-all.sh $VI_APPS/next-old npx`. Not exercised in the proof run of this skill; the first run found `shadcn@latest init` wrote Tailwind 4 CSS here, so `init` uses the legacy CLI, and its `oklch()` variables need converting to the classic HSL set before judging widget colours.
- **Routes.** `node $D/gen-routes.mjs $VI_APPS/next-latest next` (or `vite`) extracts each doc's "Your backend" `tsx` block into `components/demo/` and creates `/w/<slug>` routes plus `/api/feedback` and `/api/survey` sinks that append to `received.jsonl` in the app directory. The pattern docs' "Usage" snippets are server-action based, so the script holds hand-written wrappers that post to `/api/feedback` (names and imports come from those docs; `usage-check.mjs` below checks the snippets themselves). For the Next Error page, `node $D/patch-error.mjs $VI_APPS/next-latest/app/error.tsx` does what the Error page doc says: it deletes the placeholder `sendReport` and imports `saveErrorReport` from `@/app/actions` (a server action `gen-routes.mjs` writes, appending to `received.jsonl`). `--fetch` swaps in a `fetch('/api/feedback')` instead. `gen-routes.mjs` also writes `/w/error-server` (throws at request time under Cache Components) for the digest check. Run `node $D/usage-check.mjs $VI_APPS/next-latest` to type-check the six pattern docs' "Usage" snippets as printed; it ignores the doc placeholder `Logo`, exits 1 on any other error, and removes its files.
- **Build and serve.** `bash $C/check.sh $VI_APPS/next-latest next-latest` (tsc + build). Next: `$VI serve docs-only --app $VI_APPS/next-latest --port $((VI_PORT_BASE+0)) --label A`. Vite dev server: `$VI run docs-only --label B --port $((VI_PORT_BASE+2)) --cwd $VI_APPS/vite-app -- $VI_APPS/vite-app/node_modules/.bin/vite`. Host C on `+1`. A `next dev` of host A (the dev loop a new user runs first; Survey once crashed there) on `+3`: `$VI run docs-only --label Adev --port $((VI_PORT_BASE+3)) --cwd $VI_APPS/next-latest -- $VI_APPS/next-latest/node_modules/.bin/next dev -p $((VI_PORT_BASE+3)) -H 127.0.0.1`; run `survey.mjs` and `flows.mjs` against it with label `Adev`.
- **Walk every widget.** `node $D/survey.mjs A http://127.0.0.1:$((VI_PORT_BASE+0))` screenshots each `/w/<slug>` with its AX snapshot and console errors. `node $D/flows.mjs A http://127.0.0.1:$((VI_PORT_BASE+0)) $VI_APPS/next-latest/received.jsonl [slug...]` (on Vite pass the slugs without `error-feedback`, a Next-only page) drives pick, note and send, and records the payload delta in `$VI_EVID/results/A-all.json`. Compare each payload with the shape on the widget's doc page.
- **Error digest.** `node $D/server-error.mjs http://127.0.0.1:$((VI_PORT_BASE+0)) $VI_EVID/error-digest` (needs a route `/w/error-server` whose server component throws, in a `next start` build).
- **Proof.** Save `install-*.log`, the `tsc` and build logs, `results/*.json`, screenshots and AX dumps under the evidence directory; `node $D/montage.mjs out.png a.png b.png` tiles screenshots for review.

## Gotchas

- Emoji Feedback, Like / Dislike, Star Rating and NPS share `feedback.json`: four routes, one install.
- `shadcn add` with stdin closed and no `components.json` prints a prompt, **exits 0 and writes nothing**. Run `init -d` first (`new-host.sh` does).
- `shadcn@latest init` on Tailwind 3 / TypeScript 7 hosts writes Tailwind 4 CSS or a tsconfig option TS 7 rejects (`baseUrl`). That is the CLI, not Sentimeter; record it and work around it with a note.
- The Survey and NPS docs POST to `/api/survey` and `/api/nps`, every other widget to `/api/feedback`; `gen-routes.mjs` creates the first two. A host with only `/api/feedback` loses those payloads.
- Docs snippets come from the **site under test**; a stale local build gives stale snippets. Check `sv.ts doctor`.
- Run `survey.mjs` and `flows.mjs` with one label per host; they write `screenshots/<label>/`.
- Dark mode, 288 px and keyboard-only are other kinds' jobs; do not widen this one.
