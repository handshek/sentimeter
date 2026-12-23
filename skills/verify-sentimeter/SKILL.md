---
name: verify-sentimeter
description: Drive the real Sentimeter site (Next.js docs and landing pages with live feedback widgets) and its local registry Worker in a headless Chrome the run owns, then capture ARIA snapshots, screenshots, and HTTP proof. Use to prove a widget, docs page, install command, or registry change works the way a user meets it, before claiming it is done.
---

# Verify Sentimeter

Sentimeter's user surface is the public site in `apps/web`: the landing page,
the component pages at `/components/<slug>` with a live preview and examples of
each widget, and the install commands. The second surface is the registry Worker in
`apps/registry`, which serves the JSON that `shadcn add` installs. The hosted
dashboard is unreleased and stays closed during verification.

Everything goes through one helper, run from the repository root:

```sh
SV=skills/verify-sentimeter/scripts/sv.ts
$SV help
```

It builds the site, serves it with `next start` on a private port, starts
headless Chrome with a scratch profile, and drives pages by ARIA role and
accessible name with real mouse and keyboard events. Before reaching for a
recipe, read [`features/README.md`](features/README.md).

## Launch

```sh
$SV launch              # site only: build, then serve on http://127.0.0.1:3107
$SV launch --registry   # also build registry JSON and run `wrangler dev` on :8797
```

- Ready when it prints `ready: run <id>` with the site URL and the evidence
  directory. The build takes about 10–60 s.
- `--no-build` reuses the last build `sv launch` made and keeps that build's
  source fingerprint, so `doctor` flags it once the tree, including new
  untracked files, has changed.
- `--port`, `--chrome-port` (default 9333), and `--registry-port` move the
  ports when something else holds them.
- The build runs with `HOSTED_ANALYTICS=off` and an empty `WAITLIST_SECRET`,
  so hosted routes stay closed and the waitlist never connects, whatever
  `apps/web/.env.local` holds. Never set either for verification.
- This is not the dev loop. Do not run `bun run dev` or `dev:hosted`; the user
  owns those. `next dev` writes to `apps/web/.next/dev`, so this production
  build does not disturb it.
- Only one verification instance runs at a time, because the build writes
  `apps/web/.next`. `launch` refuses to start while a previous run is up.

## Doctor

Run it first, and again whenever anything looks off:

```sh
$SV doctor
```

It exits non-zero unless all of these hold: the site and Chrome process groups
this run started are alive; the site port is served by this run's process, not
by another one; `GET /` returns the Sentimeter site; `/sign-in` redirects to
`/dashboard`, which proves hosted mode is off; the registry answers, if
launched; the build matches the current commit and uncommitted diff; and no
recorded browser request left `127.0.0.1`. A stale build means
`$SV stop && $SV launch`.

## Drive

All browser commands act on the run's single tab.

| Command                                                   | Does                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `$SV open <path>`                                         | Navigate to `http://127.0.0.1:<port><path>` and wait for load                                          |
| `$SV click --role R --name N`                             | Scroll into view, wait until still, hit-test, real click                                               |
| `$SV hover --role R --name N`                             | Same, pointer move only                                                                                |
| `$SV type [--role textbox --name N] --text T`             | Click the field if given, then insert text                                                             |
| `$SV press <Key> [<Key>…] [--shift]`                      | Enter, Escape, Tab, Space, arrows, Home, End, Backspace                                                |
| `$SV wait --role R --name N [--state pressed]`            | Poll until it appears; `--gone` waits for removal; takes the same `--within-*` and `--nth` as `click`  |
| `$SV wait --text "Glad it worked!"`                       | Poll the rendered accessibility text                                                                   |
| `$SV snapshot [--out f.aria.txt]`                         | Accessibility tree with states such as `[pressed, focused, disabled]`                                  |
| `$SV screenshot [--role R --name N] [--full] --out f.png` | Element clip at 2× or the viewport                                                                     |
| `$SV resize <w> <h>`                                      | Resize the browser window, for example `resize 400 900`                                                |
| `$SV console <path…>`                                     | Print uncaught errors, console errors, failed loads, and hydration warnings per page as JSON           |
| `$SV net-check`                                           | Fail if any page request in the run left `127.0.0.1`, or if the recorder stopped or its log is missing |

- Names match exactly by default. `--exact false` matches a case-insensitive
  substring.
- When several elements match, the command fails and says how many.
  Disambiguate with `--within-role R --within-name N` (for example the main
  preview, `region "Live Preview"`) or `--nth i`. A scope resolves to its first
  match, and `--nth` counts the matches present at that moment.
- `click`, `hover` and `type` retry for up to `--timeout` ms (default 3000) while a
  re-render settles, and fail with the covering element's HTML if something
  else is on top. Treat that as a real finding, not as flakiness.
- Snapshots and screenshots written with a relative `--out` go into the run's
  evidence directory (`$SV evidence` prints it).

For the registry, use HTTP against `http://127.0.0.1:8797/r/<name>.json`, as
shown in [`features/registry.md`](features/registry.md).

## Evidence

Evidence lives in `~/.cache/sentimeter-verify/runs/<run-id>/evidence/`, outside
the repo, and survives `stop`. Name files `<feature>/<NN>-<state>.<ext>`.

Proof standards:

- Drive the user's path: the visible controls on the real page, by role and
  name. Never call widget internals, set state from the console, or use test
  fixtures as proof.
- Capture the action and the resulting state. Take a snapshot before and after
  the step that matters, plus one screenshot of the end state.
- Check side effects as well as the screen. The examples promise "Nothing is
  sent or stored", so finish with `$SV net-check`. For the registry, record
  status, headers, and body fields.
- Don't mock anything. Demos complete locally by design; the waitlist and
  hosted analytics are out of scope and stay off.
- A screenshot alone is not proof of a state. Pair it with the snapshot that
  shows `[pressed]`, `[disabled]`, the `status` text, or the field `value`.

## Launch check

One command answers "is the site good to go?" with a pass/fail report:

```sh
skills/verify-sentimeter/scripts/launch-check.ts          # builds, serves, checks, stops
skills/verify-sentimeter/scripts/launch-check.ts --live   # also compare the live registry
```

It launches the site like `$SV launch` (extra flags such as `--no-build` or
`--port` pass through) and stops it afterwards. If a run is already up it
checks that one and leaves it running. Each line prints `PASS`, `FAIL` or
`WARN` with its evidence, and the exit code is non-zero on any `FAIL`. The same
table is written to `~/.cache/sentimeter-verify/launch-check/<date>/REPORT.md`.

| Check                                                                                                                           | Fails when                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Crawl from `/` and `sitemap.xml`                                                                                                | A link or sitemap URL is not 2xx, or a linked page is not in the sitemap |
| External links                                                                                                                  | Never: `WARN` only                                                       |
| SEO per sitemap page: one h1, unique title and description, canonical on the site origin, `lang`, Open Graph and `twitter:card` | A tag is missing or duplicated                                           |
| `og:image`                                                                                                                      | It is not 200, not an image, or not 1200 px wide (static file or `/og`)  |
| `robots.txt` and `sitemap.xml`                                                                                                  | They disagree, or hosted, dev or frame routes are in the sitemap         |
| `/dashboard`, `/sign-in`, `/sign-up`, `/widgets`, `/spec`                                                                       | Hosted UI renders, or `/spec` is not 404                                 |
| Headers on `/`                                                                                                                  | Never: `WARN` for each missing security header                           |
| `/llms.txt` and each docs page's `/markdown`                                                                                    | A copy is not 200 text, or a link in `llms.txt` does not resolve         |
| Install lock                                                                                                                    | A page shows a `shadcn add … sentimeter` command or the registry URL     |
| Console, via `$SV console <path…>`                                                                                              | A page logs an uncaught error, a console error, or a hydration warning   |
| `--live` registry                                                                                                               | A live `/r/<item>.json` is not JSON or its files differ from this build  |

- The sitemap names the production origin, so the check maps those URLs to the
  local build. Canonical and `og:image` URLs must still be on that origin.
- The Vercel Analytics script 404s on every local build; the console check
  ignores `/_vercel/` requests for that reason.
- `--live` only sends `GET` requests to `REGISTRY_URL`, and runs
  `bun run registry:build` for the local files to compare.
- A `FAIL` is a finding about the site. Report it; do not edit the check to
  make it pass.

## Cleanup

```sh
$SV stop
```

This stops only the process groups this run started (site, Chrome, registry,
network recorder),
deletes the Chrome profile and the run marker, and prints the evidence
directory, which it keeps. Run it after every failed attempt as well. Never
kill by process name: the user may have their own `next dev`, Chrome, or
`wrangler` running. `bun run registry:build` (run by `launch --registry`)
rewrites the ignored `apps/registry/public/r/` with current output, which is
expected and needs no cleanup.

## Helpers

- `scripts/sv.ts` is an executable Bun script (`#!/usr/bin/env bun`) that drives
  Chrome through the DevTools Protocol. It needs no new dependencies.
- Chrome is expected at `/Applications/Google Chrome.app`. Override it with
  `CHROME_PATH`. Override the evidence home with `SENTIMETER_VERIFY_HOME`.
- Run state lives in `~/.cache/sentimeter-verify/current.json`, and per-run
  logs live next to `evidence/`: `build.log`, `site.log`, `chrome.log`,
  `registry.log`, and `network.log`.
