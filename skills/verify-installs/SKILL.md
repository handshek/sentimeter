---
name: verify-installs
description: Install Sentimeter's widgets into real host apps (Next.js App Router + npm, Vite React + bun, an older Next 14 + Tailwind 3 + React 18 app) with the real `shadcn add` command, then prove they install, save, theme and stay accessible. Five test kinds, each its own harness - docs-only installs, missing or odd shadcn setups, request and payload behaviour against a logging /api/feedback, shadcn presets with screenshots, and keyboard/axe accessibility. Use after a widget, registry item or docs change, and before a release, to check what a user's project gets, not what the docs site renders.
---

# Verify installs

`verify-sentimeter` drives the docs site and the registry Worker. This skill
drives the other half: the widgets **inside a host app**, installed the way a
user installs them. Read [`features/README.md`](features/README.md) before
starting; each test kind has its own recipe there.

```sh
VI=skills/verify-installs/scripts/vi.mjs     # run from the repository root
$VI ports                                    # the port map
```

Fifteen widgets come from twelve registry items (`feedback` covers Emoji
Feedback, Like / Dislike, Star Rating and NPS). The registry is **live** by
default: `https://registry.handshek.workers.dev/r/<item>.json`.

| Kind             | Question it answers                                                   | Apps      | Chrome |
| ---------------- | --------------------------------------------------------------------- | --------- | ------ |
| `docs-only`      | Can an agent that reads only the docs install and use every widget?   | 4110-4119 | 9511   |
| `missing-shadcn` | What happens on hosts with no Tailwind, no shadcn, odd aliases, TW3?  | 4120-4129 | 9512   |
| `requests`       | Right payload, retry, no duplicates, under ok/500/slow/drop/bad JSON? | 4130-4139 | 9513   |
| `themes`         | Do the widgets follow real shadcn presets, at 1280 / 390 / 288?       | 4140-4149 | 9514   |
| `a11y`           | Key-only flows, axe per state, AX tree, forced colors, zoom?          | 4150-4159 | 9515   |

Each kind owns its range and its Chrome, so kinds run in parallel as
separate subagents. A local registry takes `4100 + kind index` (4100-4104).

## Choose the model

Delegated runs should be sized to the work:

- **Mechanical install runs** (`docs-only` installs, `missing-shadcn` scenario
  scripts, `requests` matrix, `themes` setup and capture): a small model
  (Haiku) can run the scripts and report the logs. Give it the exact commands
  from the feature file.
- **Driving and judging a failure** (reading why an install broke, deciding
  whether a payload deviation is a bug): Sonnet at medium effort.
- **Visual theme judgement** (`themes` screenshots, `report.html`) and
  **accessibility judgement** (`a11y` AX trees, focus, forced colors):
  Sonnet at high effort. Use Opus only to arbitrate a disputed finding.

## Launch

```sh
$VI launch <kind>                       # scratch dirs, shared harness, a Chrome this run owns
eval "$($VI env <kind>)"                # VI_DIR, VI_APPS, VI_EVID, VI_LOGS, VI_PORT_BASE, VI_CDP, VI_REGISTRY ...
```

- Ready when it prints `ready: <kind> run <run-id>` with the run directory,
  evidence directory and Chrome port. The first launch also installs
  `playwright-core`, `axe-core` and `pngjs` into `~/.cache/sentimeter-verify/harness`
  (outside the repo, shared by every kind).
- The run lives in `~/.cache/sentimeter-verify/<run-id>/<kind>/`
  (`apps/ evidence/ logs/ scratch/ state.json env.sh`). `<run-id>` defaults to
  `installs-<timestamp>`; pass `--run-id` to group kinds under one id. Every
  later command finds the run through `installs-current-<kind>` or `--run-id`.
- Move a kind with `--port-base N --chrome-port M` (a different range of ten, a
  different Chrome). Launch refuses a taken port and refuses 3000 and 3300.
- Run the harness scripts with `node` from any directory, after the `eval`.
  They read the `VI_*` variables; without them they say how to set them.
- Chrome is expected at `/Applications/Google Chrome.app`; override with
  `CHROME_PATH`. Extra Chrome flags: `--chrome-arg=--enable-caret-browsing,...`.
  Headless Chrome shows classic 15 px scrollbars, so a "390px" viewport has
  375 px of content. Keep it; it is stricter than a phone.

### Registry: live or local

```sh
$VI launch <kind> --registry local      # bun run registry:build, then a rewriting server on 4100+index
```

Use `local` to test unmerged registry changes. Every item's
`registryDependencies` (and `feedback`, `survey`, ... between themselves)
holds an absolute `https://registry.handshek.workers.dev/r/...` URL, so a plain
local server would still pull `feedback-system` and the blocks' widget items
from production. `scripts/registry-local.mjs` serves `apps/registry/public/r`
as `/r/<name>.json` and rewrites that origin to its own in every body.
`VI_REGISTRY` (and `$REG` in the shell scripts) then points at it, and
`doctor` fails if any `registryDependencies` URL leaves the registry under
test. `registry:build` rewrites the ignored `apps/registry/public/r/`; that is
expected. A local registry cannot be combined with a docs-only run that must
read production docs, because the docs' install commands name the live URL.

## Doctor

```sh
$VI doctor <kind>
```

Read-only. Exit non-zero unless: node, npm and bun answer; the harness is
installed; the run's Chrome is alive and owns its debug port; every process the
run started (`vi.mjs serve` and `vi.mjs run`) is alive and owns its port; the
registry answers `feedback.json` and keeps its `registryDependencies` on its
own origin. Run it first, after each `serve`, and whenever anything looks off. A
failing line names the log to read.

## Drive

Each kind has a script set under `scripts/<kind>/` and a recipe in
[`features/<kind>.md`](features/README.md). Shared pieces:

| Command                                                              | Does                                                                                                                       |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `scripts/common/new-host.sh <name> <next\|vite> [all\|a,b,c\|none]`  | Fresh host + `shadcn init -d` + the documented `shadcn add <url>` per item, stdin closed. Exit 0 only if every step passed |
| `scripts/common/pty-add.sh <app> <label> <shadcn args...>`           | The same CLI in a real pty, for hosts where it prompts (answers `y` to components.json, Enter after 4 s of silence)        |
| `scripts/common/check.sh <app> <label>`                              | `tsc` (`-p tsconfig.app.json` when present) and the app's production build, logged                                         |
| `scripts/common/snapshot.sh <app> <out>`                             | Sorted file list, to diff what each CLI step wrote                                                                         |
| `$VI serve <kind> --app <dir> --port <p> --label <l>`                | `next start` or `vite preview` on a port in the kind's range, recorded by PID                                              |
| `$VI run <kind> --label <l> [--port <p>] [--env K=V,..] -- <cmd...>` | Any background process (logging backend, dev server), recorded by PID group                                                |
| `scripts/lib/pw.mjs`, `scripts/lib/env.mjs`                          | What every Node script imports: Playwright over CDP to the run's Chrome, ports from `VI_*`                                 |

Drive by ARIA role and accessible name with real mouse and keyboard events,
as `verify-sentimeter` does. Widget handles that held across all runs: radios
and checkboxes are `sr-only` inputs, so click the wrapping `<label>`; the
locked state while sending is `aria-disabled` / `readOnly`, not `disabled`;
Send's accessible name cycles Send / Sending / Retry (Survey: Finish;
Cancel-flow: Cancel plan); success is a `role=status` with the thank-you text;
errors are `role=alert`; scope note lookups to `[data-slot=feedback-note]`, not
the first `<textarea>`.

## Evidence

Evidence goes to `~/.cache/sentimeter-verify/<run-id>/<kind>/evidence/`
(`$VI_EVID`), outside the repo. It survives `stop`. Name files
`<feature>/<NN>-<state>.<ext>`; write the judgement as `FINDINGS.md` next to
them with severity, widget, host, steps, expected, actual, and the evidence
path for each finding. Logs of every install and build are in `$VI_LOGS`.

Proof standards:

- Run the user's path: the documented `shadcn add <url>` against the registry
  under test, then the widget in the browser by role and name. Never copy
  files from `packages/widgets`, call widget internals, or set state from the
  console. A docs-only run reads only the site, `/llms.txt` and its Markdown
  copies, never the repository.
- Capture the action and the resulting state: the install log and the tree
  diff, the build result, a before and after snapshot, a screenshot of the end
  state. A screenshot alone proves nothing; pair it with the AX snapshot or the
  payload.
- Verify side effects beside the screen. The saved request is read from the
  backend's own JSON-lines log (`$VI_EVID/logs/<fw>-requests.jsonl`), not from
  the widget. Count requests: a retry or a double click must not duplicate.
- Mocks only at the production boundary: the logging backend stands in for the
  host's server and nothing else. Do not intercept the registry.
- The CLI exiting 0 is not proof: read what it wrote (`snapshot.sh` diffs). Known
  cases of exit 0 with nothing installed are in the `missing-shadcn` gotchas.
- Report an unreachable path with the command you tried and the unmet
  precondition. Do not count it as verified through another path.
- Scratch hosts use the host's own versions (`latest`); record them
  (`next`, `react`, `tailwindcss`, `shadcn` from `package.json`) in the findings.

## Cleanup

```sh
$VI stop <kind>                    # kills only what this run started, by PID group; deletes the Chrome profile
$VI stop <kind> --label <l>        # one server or backend
$VI stop <kind> --purge-apps       # also delete the scratch apps (hundreds of MB of node_modules)
```

`stop` signals the process groups recorded in `state.json`, after checking that
the PID still runs the command it started (a recycled PID is skipped). It prints
the evidence and log directories, which it keeps. Never kill by process name or
port: the user's `bun run dev` on :3000 and docs server on :3300 are not yours,
and neither is `verify-sentimeter`'s :3107 (stop that with its own
`scripts/sv.ts stop`). Run `stop` after every failed attempt too. A run that
crashed is stopped with the same command; `doctor` shows what is left.

## Helpers

All scripts are executable and print their usage with no arguments or in their
first comment line. Ports are offsets of `$VI_PORT_BASE`.

- `scripts/vi.mjs`: `launch env doctor serve run stop harness ports`.
- `scripts/registry-local.mjs --port P [--dir apps/registry/public/r]`: the rewriting registry server.
- `scripts/lib/`: `env.mjs` (paths, ports), `pw.mjs` (playwright-core, axe, pngjs).
- `scripts/common/`: `env.sh`, `new-host.sh`, `make-next.sh`, `make-vite.sh`, `vite-alias.mjs`, `pty-add.sh`, `ptyrun.py`, `shadcn.sh`, `check.sh`, `snapshot.sh`, `serve.sh`, `stop.sh`.
- `scripts/docs-only/`, `missing-shadcn/`, `requests/`, `themes/`, `a11y/`: one set per kind, listed in its feature file.
- Related skills: [`verify-sentimeter`](../verify-sentimeter/SKILL.md) serves the docs site for the `docs-only` kind (`INSTALL_COMMANDS=live` unlocks the install commands); [`probe-registry-components`](../probe-registry-components/SKILL.md) is for other registries' components, not Sentimeter's.
