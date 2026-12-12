---
name: probe-registry-components
description: Install components from any shadcn registry into a scratch Vite lab outside the repo with the real shadcn CLI, render them in small host frames (narrow columns, a Popover, a sidebar), and measure width, overflow, wrapping, and small targets with screenshots. Use to learn how other registries' components behave in small containers before borrowing an idea for Sentimeter's widgets.
---

# Probe registry components

Sentimeter's widgets must work in a 288px container. This skill tests how
other registries handle the same squeeze: it installs their components exactly
as a user would get them, renders them in small host frames, and reports what
does not fit.

Everything goes through one Bun script, run from the repository root:

```sh
P=skills/probe-registry-components/scripts/probe.ts
$P help
```

## Lab

The lab is a Vite + React + Tailwind v4 app created by
`shadcn init --template vite --defaults` at `~/.cache/sentimeter-lab`, outside
the repo. `setup` creates it once and adds shadcn's `popover` for the popover
frame. Later commands reuse it, and `add` or `probe` run `setup` first if the
lab is missing.

```sh
$P setup
```

- The defaults give the `base-nova` style (Base UI primitives, neutral theme).
  Third-party items bring their own dependencies, Radix included.
- The lab is a git repo. Each `add` prints the files and dependencies that
  arrived and commits them, so `git -C ~/.cache/sentimeter-lab log --stat`
  shows what every item brought.
- Probe files (`probe.html`, `vite.probe.config.ts`, `src/probe/`) are
  rewritten on every run and excluded from the lab's git status.
- To start over, delete `~/.cache/sentimeter-lab` and run `setup` again.
  `SENTIMETER_LAB` moves the lab.

## Add

```sh
$P add toggle-group                 # shadcn's own registry
$P add @kibo-ui/rating              # a namespaced registry from the directory
$P add https://example.com/r/x.json # any registry item URL
```

This runs `bunx shadcn@latest add <items> --yes` in the lab, so files land
where shadcn puts them (for example `src/components/kibo-ui/rating/index.tsx`).
Extra flags such as `--overwrite` pass through. stdin is closed, so if shadcn
asks a question (overwrite, a private registry's login), the command fails and
prints the command to run yourself. Stop there and ask the user; don't work
around it.

## Probe

```sh
$P probe --snippet skills/probe-registry-components/examples/rating.tsx
$P probe src/components/ui/some-file.tsx            # its default export, no props
$P probe src/components/kibo-ui/rating/index.tsx#Rating
$P probe --snippet my-usage.tsx --widths 240,288,320
```

- **What renders.** A lab file path renders its default export with no props,
  or the named export after `#`. Most registry components need children or
  props, so usually you write a snippet: a small TSX file whose default export
  renders the component the way its docs show. It is copied into the lab, so
  import with the lab's `@/` alias, not relative paths. Starters live in
  [`examples/`](examples/).
- **Frames.** A plain column at each `--widths` value (default
  `240,288,320,390,640`), shadcn's `Popover` open at its default `w-72`, and a
  16rem sidebar-like column with `p-2`, like a shadcn `SidebarGroup`. The
  viewport stays 1280px wide (`--viewport`), so a component that sizes itself by
  `sm:` breakpoints instead of its container shows that here.
- **How.** It builds the lab with Vite, serves the build from the script on
  `127.0.0.1:3121` (`--port`), and drives headless Chrome on `:9334`
  (`--chrome-port`) over the DevTools Protocol with a scratch profile. Both stop
  when the probe ends, including on failure. It refuses port 3000, where the
  user's dev server runs.

### Report

Results go to `~/.cache/sentimeter-probes/<name>-<timestamp>/` (`--out`
overrides): one 2x PNG per frame, `report.txt`, and `report.json`. Per frame:

| Column          | Meaning                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| container       | Content-box width the component gets, in CSS px                                                             |
| component       | Width of the component's outer box; `+N out` when it passes the container's right content edge              |
| overflow        | Innermost elements with `scrollWidth > clientWidth`: `spills` (visible), `clipped` (hidden), `scrolls`      |
| wrapped         | Elements whose own text runs onto more than one line                                                        |
| narrow<24       | Interactive targets narrower than 24px, plus text squeezed into a box under 24px                            |
| smallest target | Smallest interactive box; details name it (`(unnamed)` flags a button or link with no text or `aria-label`) |

Open the PNGs and check that they agree with the numbers before you quote them.
The container shows as a dashed outline in columns; text in its own
element is what `wrapped` counts.

## Limits

- One light theme, no interaction: the probe measures the first render. Hover,
  open menus, and selected states need a snippet that renders them.
- A component that stretches (a flex child in the popover) reports the
  stretched width, not its visible content.
- Frames are imitations of host layouts, not the real `Sidebar` component.
- Chrome is expected at `/Applications/Google Chrome.app`; set `CHROME_PATH`
  otherwise.
