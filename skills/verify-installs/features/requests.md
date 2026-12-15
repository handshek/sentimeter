# Requests and payloads

Every widget saves through the host's `submit` handler. This kind installs all
12 registry items into a Next.js host and a Vite host, wires each widget to a
real `POST /api/feedback` that logs JSON lines and can be switched into
failure modes, and checks the payload shape, the error and Retry path, and that
nothing is sent twice or lost.

## Sub-features

- `req-payload`: the happy-path body matches the documented shape, with `Content-Type: application/json` and the `x-widget` header the docs' `saveFeedback` sets.
- `req-failure`: for `badjson` (200 with invalid JSON), `http500`, `slow500` (3 s then 500), `network` (socket destroyed) and `abort` (browser-side), the widget shows `role=alert`, keeps the note and picks, reads **Retry**, and the retry sends the identical body.
- `req-slow`: while a request is in flight the sending state is present (`data-state=sending` or `aria-busy`), controls are locked, and typing mid-send is ignored.
- `req-duplicates`: double click, Enter twice, StrictMode double effects and navigating away mid-send produce exactly one request.
- `req-edges`: a 5000-character note, emoji / RTL / ZWJ text, whitespace-only notes and HTML text arrive verbatim or trimmed as documented, and HTML stays inert.
- `req-nosubmit`: without `onSubmit` the widget completes locally and sends nothing.
- `req-extras`: Response Feedback thumbs-up sends at once, Survey skip / Back / retry keep answers, Selection quote rules, Toast once per session, Cancel-flow guarded while sending and `cancelPlan` called once, Floating bottom sheet at 390 px, Error page boundary.

## How to get to it (user POV)

- A developer pastes the docs' "Your backend" `saveFeedback`, installs the widget and submits feedback while their server is healthy, slow, failing or unreachable.
- The checks run the same widgets through a lab page, `/?w=<id>` with ids `emoji like star nps survey form response toast selection floating report error helpful aftertask cancel` (add `&nosubmit=1` to omit `onSubmit`).

## Driving it with the requests harness

Preconditions: `$VI launch requests` (add `--registry local` for unmerged registry changes), `eval "$($VI env requests)"`, `$VI doctor requests`. `R=skills/verify-installs/scripts/requests`. Ports: Next app `+1`, Vite backend `+2`, Vite app `+3`, Next backend `+4`.

- **Build the Next host.** `bash $R/setup-host.sh next` creates `$VI_APPS/next-app` (Next + npm, `init -d`, all 12 `shadcn add <url>`), copies `lab.tsx` and the host page, adds an `/api` rewrite to the logging backend while keeping the config `create-next-app` wrote, then type-checks and builds. Expect `init exit=0`, twelve `add <item> exit=0`, `tsc exit=0`, `build exit=0`.
- **Build the Vite host.** `bash $R/setup-host.sh vite` (bun, dev server with a proxy for `/api`, StrictMode).
- **Start backend and host.** `bash $R/start-host.sh next` starts `backend.mjs` and `next start`, both recorded by PID; `$VI doctor requests` shows both. For Vite the host is `vite` (dev), not a build.
- **Control switch.** `curl -s -XPOST http://127.0.0.1:$((VI_PORT_BASE+4))/api/control -d '{"mode":"slow500"}'` selects `ok | http500 | slow | slow500 | network | badjson`; `GET /api/log` returns the JSON lines, `POST /api/log/reset` clears them. The runner sets modes itself.
- **Generic matrix.** `node $R/run.mjs next '^(emoji|star|helpful)$' '^(happy|http500|slow|dblclick|network|badjson)$'` drives each widget through each scenario in a fresh browser context (arguments: app, widget regex, scenario regex; omit them for all 15 widgets x 16 scenarios). It prints `PASS|FAIL <app> <widget> <scenario>` and writes `$VI_EVID/results/<app>.jsonl`, `shots/<app>/`, and one request-log slice per scenario under `logs/<app>/`.
- **Widget-specific extras.** `node $R/extras.mjs next` (regex filter optional) writes `results/<app>-extras.jsonl`.
- **Summary.** `node $R/summarize.mjs` writes `$VI_EVID/matrix.md` (pass/fail grid) and prints each failing check.
- **Explorers.** `node $R/aria.mjs next emoji survey` prints a widget's AX snapshot; `locked-controls.mjs` lists each control's `disabled` / `aria-disabled` / `readOnly` while sending; `selection-bar-tall.mjs` and `selection-info.mjs` inspect the Selection Feedback bar.
- **Proof.** For each widget keep the `PASS` line, the result record (checks, body, headers), the screenshots before send, on error and after retry, and the backend's own line in `$VI_EVID/logs/next-requests.jsonl`. Check that request counts match (`exactly 1 POST /api/feedback`) rather than trusting the widget's thank-you.

## Gotchas

- Radios and checkboxes are `sr-only`: the scripts click the wrapping `<label>`. Locked state is `aria-disabled` / `readOnly`, not `disabled`. Send's name cycles Send / Sending / Retry (Survey: Finish; Cancel-flow: Cancel plan). Success is a `role=status`.
- On the Next host `/api` is a rewrite to the Bun/Node backend, so the `network` mode is a proxy reset (`net::ERR_FAILED`); the `abort` scenario (the browser aborts the request) is the faithful network failure for both hosts.
- The `error` widget has no `onSubmit`: the host's edit of `app/error.tsx` posts, so its `nosubmit` check is N/A.
- Creating the host with Next's latest scaffold may turn `cacheComponents` on and render in a serif fallback font when the font step cannot download. Do not log serif screenshots as a design finding.
- The backend log is truncated by `run.mjs` at every scenario; read `logs/<app>/<widget>__<scenario>.json` for a scenario's request slice, and `logs/<fw>-requests.jsonl` only for the last one.
- `vi.mjs run` probes the backend once (`GET /`), so the first log line is that probe; scenarios reset the log.
- The default `init` preset is Base UI. Radix hosts are not part of this matrix; the Floating button's Base UI trigger problem (nested `<button>`) appears here as scenario failures, see `a11y`.
- Match the `x-widget` header to the lab id; it is how the log tells widgets apart.
