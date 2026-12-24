# Sentimeter verification map

This directory is the maintained source for verifying what Sentimeter users
see and install. Read this index before driving the app, then follow the
matching feature file. Every name below was read from a live accessibility
snapshot. When the UI changes, update the file rather than working around it.

## Baseline preconditions

- Run `$SV launch` (add `--registry` for registry work), where `SV` is
  `skills/verify-sentimeter/scripts/sv.ts`, run from the repository root.
- `$SV doctor` passes: this run owns the site, hosted mode is off, the build
  matches the tree, and nothing has left `127.0.0.1`.
- The site is at `http://127.0.0.1:3107`, and the registry, if launched, at
  `http://127.0.0.1:8797`.
- Never drive an instance this run did not start, including the user's
  `bun run dev` on :3000.

## Driving conventions

- Start each recipe with `$SV open <path>`. Navigation resets widget state.
- Locate controls by role and accessible name. Component pages repeat each
  widget's group name ("<Widget> example") and reaction names in the main
  preview and every example, so scope with
  `--within-role region --within-name "Live Preview"` for the main preview, or
  `--within-role region --within-name "Examples" --nth i` for an example. A
  `--within-role group --within-name "<Widget> example"` scope resolves to its
  first match, the main preview; `snapshot` needs a scope whose name is
  unique.
- Treat the commands as literal, with quoted names unchanged.
- Read state from `$SV snapshot`: `[pressed]`, `[disabled]`, `[focused]`,
  `[checked]`, `[selected]`, `value="…"`, and `status` text.

## Proof and skip reporting

- Save a before and an after snapshot around the step that matters, plus one
  screenshot of the end state, as `<feature>/<NN>-<state>.(aria.txt|png)`.
- End every browser recipe with `$SV net-check`. Local examples must not
  touch the network.
- Registry proof records the status line, the relevant headers, and the body
  fields.
- Record which entry point you used. If an entry point can't be reached, report
  it with the command you tried and the precondition that failed. Do not
  count it as verified through a different path.

## Feature entry contract

Each feature file has an H1 title and a one-paragraph summary, followed by
exactly four H2 sections: `Sub-features`, `How to get to it (user POV)`,
`Driving it with sv`, and `Gotchas`. Keep implementation details out; name
user paths, stable handles, required state, commands, and observable proof.

## Features

- [Widget demos](./widget-demos.md): the live preview and examples on each
  component page (emoji, thumbs, stars, NPS, feedback form, survey). Select,
  comment, send, cancel, reset, and keyboard use.
- [Preview toolbar](./preview-toolbar.md): the Preview/Code tabs, the Layout
  switch, Phone width, Reset, and the examples' own tabs.
- [Install command](./install-command.md): package-manager tabs, Copy command,
  the file list, and the Markdown copies for agents.
- [Landing page](./landing-page.md): the hero, the component and pattern
  cards, the closing example, navigation and search, and the theme toggle.
- [Registry](./registry.md): the Worker serving `/r/<name>.json`, which
  `shadcn add` installs.

Not mapped yet: the block pages at `/components/patterns/<slug>`, the
`/components` index, `/design-system` chapters, `/components/getting-started`,
the contents of the search dialog (`Search ⌘K`), and `/privacy`. The hosted dashboard and waitlist
are deliberately out of scope. They must stay closed during verification.
