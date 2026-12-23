# Sentimeter install verification map

This directory is the maintained source for verifying what a developer gets
when they install Sentimeter's widgets into their own app. Read this index
before driving anything, then follow the matching feature file. Commands run
from the repository root.

## Baseline preconditions

- Set `VI` to `skills/verify-installs/scripts/vi.mjs`. Launch one kind:
  `$VI launch <kind>`, then `eval "$($VI env <kind>)"`. `$VI doctor <kind>`
  passes before any drive.
- The registry under test is `$VI_REGISTRY`: live
  (`https://registry.handshek.workers.dev/r`) unless the run was launched with
  `--registry local`. Say which one in every finding.
- Each kind has its own ports and Chrome (`$VI ports`). Never drive an
  instance this run did not start, and never touch :3000 (the user's dev
  loop), :3300 or :3107.
- Hosts are scratch apps under `$VI_APPS`, outside the repository. The matrix:
  Next.js App Router + npm and Vite React + bun, both Tailwind v4 / React 19
  (`skills/verify-installs/scripts/common/new-host.sh`), plus an older Next 14 + Tailwind 3 +
  React 18 app (`VI_NEXT=14`, see [docs-only](./docs-only.md)).

## Driving conventions

- Install exactly as the docs print it: `shadcn add "<registry-url>"`, one
  item per command, stdin closed (the way an agent runs it). Use
  `skills/verify-installs/scripts/common/pty-add.sh` only where a person would see a prompt.
- Locate controls by role and accessible name; radios and checkboxes are
  `sr-only` inputs, so click the wrapping `<label>`.
- Read what the CLI wrote (`snapshot.sh` diff), not just its exit code.
- Read the saved payload from the backend's own log, not from the widget.
- Record host versions and which registry (live/local) in every finding.

## Proof and skip reporting

- Evidence goes to `$VI_EVID/<feature>/<NN>-<state>.<ext>`; judgement in a
  findings file beside it. A screenshot is paired with an AX snapshot or a
  payload.
- A finding states severity (blocker: cannot install or use; major: broken for
  a class of hosts or against a docs claim; minor; nit), widget, host, steps,
  expected, actual, evidence path. Mark anything you could not confirm as
  unconfirmed.
- Report an unreachable path with the command tried and the unmet
  precondition. Do not count it as verified through another path.

## Feature entry contract

Each feature file has an H1 title and a one-paragraph summary, followed by
exactly four H2 sections: `Sub-features`, `How to get to it (user POV)`,
`Driving it with <harness>`, and `Gotchas`.

## Features

| Kind             | File                                     | Suits model                                                       | Covers                                                                                                                     |
| ---------------- | ---------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `docs-only`      | [docs-only.md](./docs-only.md)           | Haiku for installs, Sonnet medium for reading failures            | An agent that reads only the docs installs all 15 widgets into three apps                                                  |
| `missing-shadcn` | [missing-shadcn.md](./missing-shadcn.md) | Haiku runs the scenario scripts, Sonnet medium judges             | No Tailwind, Tailwind without shadcn, missing or custom Button, Base UI, custom aliases, name clash, Tailwind 3 / React 18 |
| `requests`       | [requests.md](./requests.md)             | Haiku or Sonnet medium                                            | Payload shapes, retry, duplicates, ok / 500 / slow / slow-500 / drop / bad JSON                                            |
| `themes`         | [themes.md](./themes.md)                 | Haiku for setup and capture, Sonnet high for the visual judgement | Real shadcn presets plus 18px / 13px / RTL overlays, light and dark, 1280 / 390 / 288                                      |
| `a11y`           | [a11y.md](./a11y.md)                     | Sonnet high                                                       | Key-only flows, axe per state, AX tree, forced colors, reduced motion, zoom                                                |

Kinds are independent: run them as parallel subagents, one launch each.

## What the skill's own proof exercised

Written 2026-12-15 so the next maintainer knows which recipes were run end to
end and which are carried over from the first test round (2026-12-15, five
agents) and only syntax-checked.

- Proven end to end on 2026-12-15 against a local registry: `requests` on
  the Next + npm and Vite + bun hosts, `missing-shadcn` scenarios 1 to 7,
  `themes` across 12 presets and three overlays, and `a11y` on Base UI and
  Radix hosts.
- `docs-only` was re-run end to end on 2026-12-15 against the live registry (run id `docs-only-2026-12-15b`, Next + npm and Vite + bun, plus a `next dev` pass); its gen-routes, patch-error and fetch-docs scripts were fixed then. Re-run on 2026-12-23 on the same two hosts, without the `next dev` pass; the Survey flow now starts from its intro slide. Host C (Next 14) was not repeated.
