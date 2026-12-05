# shadcn bases and icon libraries

Dated 2026-12-03. How shadcn lets a project pick its primitive library (the
"base") and its icon library, whether those mechanisms reach a third-party
registry item, and what that means for a single-file `emoji-feedback.tsx`.
Read from source and first-party APIs on the research date. GitHub links are
pinned to the commit that was read:

- shadcn/ui [`7850282`](https://github.com/shadcn-ui/ui/tree/785028269797bb650d76465df23536869651bf3b) (CLI `shadcn` 4.24.0, plus `@shadcn/registry`, which now holds the schema and transformers)
- Radix Primitives [`eb3a2b7`](https://github.com/radix-ui/primitives/tree/eb3a2b7091293e27df8f9ba906632d8daa3d81a3)
- Base UI [`47af374`](https://github.com/mui/base-ui/tree/47af3741b7893ce16ec7035a7ed4f755d618d39c)

Below, `S/` stands for
`https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/`.
Sentimeter's registry address is written as `<registry-url>` and its namespace
as `@<namespace>`.

## Summary

- `components.json` has no `base` field. The base is the prefix of `style`
  (`base-nova`, `radix-nova`, `aria-nova`, `ui-sdk-nova`). Legacy styles such
  as `new-york-v4` count as Radix. The icon library is `iconLibrary`, one of
  `lucide`, `tabler`, `hugeicons`, `phosphor`, `remixicon`.
- shadcn ships one JSON file per base and style combination, built ahead of
  time, at `/r/styles/{style}/{name}.json`. The CLI picks the right one by
  putting the project's `style` into the URL. There is no base transform at
  install, apart from rewriting `asChild` to `render` for `base-` styles.
- Icons are switched at install by a transform. Source uses
  `<IconPlaceholder lucide="CheckIcon" tabler="IconCheck" ... />` with every
  library's name written inline, and the CLI swaps in the host library's
  import and element.
- The icon transform runs on every installed code file, including
  third-party items fetched by URL or `@namespace`. Base selection reaches a
  third-party item only through a `{style}` placeholder in a namespaced
  registry URL. A plain URL install gets no base selection.
- Base UI's `@base-ui/react` passed the `radix-ui` package in weekly
  downloads in November 2026, and shadcn made Base UI its default on
  2026-07-02. Radix still ships, but its repository has been quiet since
  2026-10-14. shadcn now also offers React Aria (and has an undocumented
  `ui-sdk` base), so no single primitive covers every host.
- Recommendation: own a small radio group built on native
  `<input type="radio">` (no primitive dependency), and use `IconPlaceholder`
  for the faces and the confirm check, with the existing `glyphs` prop as the
  escape hatch.

## 1. How components.json records the base and the icon library

**What it teaches:** the base is encoded in `style`, not stored on its own,
and `components.json` rejects unknown keys. A widget that wants to know the
host's base must read the `style` prefix the same way shadcn does.

- The schema is `rawConfigSchema` in
  [`S/packages/registry/src/registry/schema.ts` L33-L66](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/schema.ts#L33-L66).
  Its fields are `style` (string, required), `rsc`, `tsx`, `tailwind`,
  `iconLibrary` (string, optional, L46), `rtl`, `menuColor`, `menuAccent`,
  `aliases` and `registries`. It ends with `.strict()`, so a `base` key would
  fail validation.
- A `base` field exists only on presets (`presetSchema`,
  [L351-L370](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/schema.ts#L351-L370)),
  which `shadcn create` and `init` use to write `components.json`, not in
  `components.json` itself.
- Allowed bases are `radix`, `base`, `aria` and `ui-sdk`
  (`PRESET_BASES`,
  [`S/packages/registry/src/preset/preset.ts` L13](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/preset/preset.ts#L13)).
  Styles are `nova`, `vega`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea`
  ([L32-L41](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/preset/preset.ts#L32-L41)).
  `components.json` stores the pair as `style: "<base>-<style>"`, and
  `parsePresetStyle` splits it on the first matching base prefix
  ([L21-L30](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/preset/preset.ts#L21-L30)).
- `getBase` is the canonical rule: no style means `base`; any style without a
  base prefix (`new-york`, `new-york-v4`, `default`) means `radix`
  ([`S/packages/registry/src/get-config.ts` L317-L326](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/get-config.ts#L317-L326)).
- `iconLibrary` is a free string in the schema. The values the install
  transform understands are the keys of `iconLibraries`: `lucide`, `tabler`,
  `hugeicons`, `phosphor`, `remixicon`
  ([`S/packages/registry/src/icons/libraries.ts`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/icons/libraries.ts);
  same list as `PRESET_ICON_LIBRARIES`,
  [preset.ts L97](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/preset/preset.ts#L97)).
  `radix` (Radix Icons) survives only as a legacy value that
  `shadcn migrate icons` can read
  ([`S/packages/shadcn/src/migrations/migrate-icons.ts` L32-L45](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/src/migrations/migrate-icons.ts#L32-L45)).
- If `iconLibrary` is missing, `getConfig` fills in `lucide`, or `radix` when
  `style` is exactly `new-york` (the Tailwind v3 style)
  ([get-config.ts L37-L39](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/get-config.ts#L37-L39)).
- The CLI flag is `init -b, --base <base>` with `base`, `radix`, `aria`
  ([CLI docs](https://ui.shadcn.com/docs/cli)). `init` defaults to `base`
  ([`S/packages/shadcn/src/commands/init.ts` L196](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/src/commands/init.ts#L196)).
- The public [components.json docs](https://ui.shadcn.com/docs/components-json)
  still show `"style": "new-york"` and do not document `iconLibrary`. The
  schema source above is the reliable reference.

## 2. How shadcn ships one component for every base

**What it teaches:** shadcn writes each component once per base by hand and
builds a separate installable file for every base and style pair. Selection
happens in the URL, not in a transform.

- Authored source lives in parallel trees: `bases/base/`, `bases/radix/`,
  `bases/aria/` (and `bases/ui-sdk/`). The registry README says shared
  surfaces must be edited in both trees and only imports and primitive APIs
  should differ
  ([`S/apps/v4/registry/README.md`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/README.md),
  [`S/apps/v4/registry/bases/README.md`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/README.md)).
  For example the radio group:
  [`bases/radix/ui/radio-group.tsx`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/radix/ui/radio-group.tsx)
  imports `RadioGroup` from `radix-ui`,
  [`bases/base/ui/radio-group.tsx`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/base/ui/radio-group.tsx)
  imports from `@base-ui/react/radio` and `@base-ui/react/radio-group`, and
  [`bases/aria/ui/radio-group.tsx`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/aria/ui/radio-group.tsx)
  imports from `react-aria-components`. The three wrappers have different
  prop types (Radix `onValueChange(value: string)`, Base UI
  `onValueChange(value, eventDetails)`, React Aria `onChange`).
- Each base is a `registry:style` item that carries its primitive dependency
  (`@base-ui/react`, `radix-ui`, `react-aria-components`,
  `@ui-sdk/react`), in
  [`S/apps/v4/registry/bases.ts`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases.ts).
  Component items do not repeat it: the served
  [`base-nova/checkbox.json`](https://ui.shadcn.com/r/styles/base-nova/checkbox.json)
  lists only `cn` as a dependency.
- The build crosses every base with every style
  (`STYLE_COMBINATIONS`,
  [`S/apps/v4/scripts/build-registry.mts` L68-L75](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/scripts/build-registry.mts#L68-L75))
  and runs `transformStyle` to turn `cn-*` marker classes into that style's
  classes
  ([L638-L642](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/scripts/build-registry.mts#L638-L642)).
  Output lands at `/r/styles/<base>-<style>/<name>.json`. All four
  `/r/styles/{base-nova,radix-nova,aria-nova,ui-sdk-nova}/radio-group.json`
  returned HTTP 200 on the research date.
- The CLI chooses the file by URL. The built-in registry is
  `"@shadcn": "${REGISTRY_URL}/styles/{style}/{name}.json"`
  ([`S/packages/registry/src/registry/constants.ts` L45](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/constants.ts#L45)),
  and `buildUrlFromRegistryConfig` replaces `{style}` with the project's
  `config.style`
  ([`S/packages/registry/src/registry/builder.ts` L58-L82](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/builder.ts#L58-L82)).
  Bare names fall back to `styles/${config.style}/${item}.json`
  ([`resolver.ts` L122](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/resolver.ts#L122)).
- The only base-aware install transform is `transformAsChild`, which runs
  when `config.style` starts with `base-` and rewrites Radix-style `asChild`
  usage to Base UI's `render` prop
  ([`S/packages/registry/src/transformers/transform-aschild.ts` L29-L42](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/transformers/transform-aschild.ts#L29-L42)).
  It does not rewrite primitive imports, so it cannot turn a Radix radio
  group into a Base UI one.

## 3. How icon library switching works

**What it teaches:** there is no lookup table at install. The author writes
each library's icon name on a placeholder element, and the CLI keeps the one
that matches `iconLibrary`.

- Authored source, from
  [`bases/base/ui/checkbox.tsx` L6 and L22-L28](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/base/ui/checkbox.tsx#L22-L28):

  ```tsx
  import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder";

  <IconPlaceholder
    lucide="CheckIcon"
    tabler="IconCheck"
    hugeicons="Tick02Icon"
    phosphor="CheckIcon"
    remixicon="RiCheckLine"
  />;
  ```

- The served JSON keeps the placeholder. The live
  [`base-nova/checkbox.json`](https://ui.shadcn.com/r/styles/base-nova/checkbox.json)
  and [`radix-nova/checkbox.json`](https://ui.shadcn.com/r/styles/radix-nova/checkbox.json)
  both still import `IconPlaceholder`, so the switch happens on the host's
  machine. The legacy
  [`new-york-v4/checkbox.json`](https://ui.shadcn.com/r/styles/new-york-v4/checkbox.json)
  imports `CheckIcon` from `lucide-react` directly.
- In shadcn's own site, `IconPlaceholder` is a real component that reads the
  chosen library from the URL and lazy-loads it
  ([`S/apps/v4/app/(app)/(create)/components/icon-placeholder.tsx`](<https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/app/(app)/(create)/components/icon-placeholder.tsx>)).
- The install transform is `transformIcons`
  ([`S/packages/registry/src/transformers/transform-icons.ts`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/transformers/transform-icons.ts)):
  - L36-L43: reads `config.iconLibrary` and returns the code unchanged when
    it is not one of the five libraries.
  - L65-L70: finds self-closing JSX elements named exactly `IconPlaceholder`.
  - L146-L160: takes the attribute named after the target library; if it is
    missing, that placeholder is left as is.
  - L162-L171: deletes every library-named attribute; any other attribute
    (`className`, `aria-hidden`, `size`) is kept and passed to the icon.
  - L180-L220: builds the element from the library's `usage` template, so
    lucide gives `<SmileIcon className="..." />` and hugeicons gives
    `<HugeiconsIcon icon={SmileIcon} strokeWidth={2} className="..." />`.
  - L274-L283: removes every import whose path contains `icon-placeholder`,
    whatever the rest of the path is, then L296-L318 add
    `import { ... } from "<library package>"`.
- The library table (package names, import template, usage template) is
  `iconLibraries` in
  [`S/packages/registry/src/icons/libraries.ts`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/icons/libraries.ts):
  `lucide-react`; `@tabler/icons-react`; `@hugeicons/react` plus
  `@hugeicons/core-free-icons`; `@phosphor-icons/react`; `@remixicon/react`.
- The CLI does not add the icon package per item. Icon packages are installed
  when a project is created (`iconLibraries[iconLibrary].packages` in
  [`S/packages/shadcn/src/templates/next.ts` L138](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/src/templates/next.ts#L138))
  or by `migrate icons`.
- A name mapping file does exist, but only for `shadcn migrate icons`, which
  rewrites already-installed code: the CLI fetches
  [`/r/icons/index.json`](https://ui.shadcn.com/r/icons/index.json) (192
  entries)
  ([`S/packages/shadcn/src/utils/registry-api.ts` L28-L36](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/src/utils/registry-api.ts#L28-L36)).
  Of the five faces it maps only `Smile`.

## 4. Do these mechanisms reach third-party items?

**What it teaches:** icon switching reaches every third-party code file.
Base selection reaches a third-party item only when the item is installed
through a namespace whose URL contains `{style}`.

### Icons: yes, for any source

- Every installed file goes through `updateFiles`, which runs the same
  transformer list for all sources, including `transformIcons`
  ([`S/packages/registry/src/updaters/update-files.ts` L165-L197](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/updaters/update-files.ts#L165-L197)).
  The only gates are the file type and the env-file check: files typed
  `registry:file` or `registry:item` skip all transforms (L168-L172). So the
  widget file must be typed `registry:ui` or `registry:component`.
- `isRemote` is passed through but only `transformImport` reads it, to
  rewrite `@/` aliases
  ([`transform-import.ts` L193-L208](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/transformers/transform-import.ts#L193-L208)).
  Nothing in `transformIcons` checks where the item came from.
- The same pipeline runs `transformCleanup`, which strips every `cn-*` class
  token except `cn-font-heading` from `className` strings and `cva()` calls
  ([`transform-cleanup.ts` L17-L29](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/transformers/transform-cleanup.ts#L17-L29)).
  Widget source must not use class names that start with `cn-`.

### Base: only through a `{style}` namespace

- A direct URL install skips registry configs entirely:
  `buildUrlAndHeadersForRegistryItem` returns `null` for URLs, local files
  and GitHub addresses
  ([`builder.ts` L28-L40](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/builder.ts#L28-L40)),
  and `fetchRegistryItems` fetches the URL as written
  ([`resolver.ts` L103-L110](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/resolver.ts#L103-L110)).
  The server never learns the host's style.
- A namespaced install (`@<namespace>/emoji-feedback`) goes through
  `buildUrlFromRegistryConfig`, which fills `{style}` for third-party
  registries exactly as for `@shadcn`
  ([`builder.ts` L58-L82](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/builder.ts#L58-L82)).
  This is documented: "Use this when you want to serve different versions of
  the same resource. For example, you can serve a different version of a
  component for each style"
  ([namespace docs](https://ui.shadcn.com/docs/registry/namespace), source
  [`namespace.mdx` L245-L257](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/content/docs/registry/namespace.mdx#L245-L257)).
- The namespace URL can come from the host's `components.json`
  `registries`, from `package.json`, or from the public registry directory.
  `ensureRegistriesInConfig` checks them in that order
  ([`S/packages/shadcn/src/utils/registries.ts` L26-L75](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/src/utils/registries.ts#L26-L75)).
  21 of the 641 entries in the live
  [`/r/registries.json`](https://ui.shadcn.com/r/registries.json) use a
  `{style}` URL, so directory registries already do this.
- The value substituted is the full style string (`base-nova`, `radix-luma`,
  `new-york-v4`, `aria-sera`). Our registry Worker would map it to a base
  with the same rule as `getBase` in section 1, and fall back to one variant
  for anything unknown.
- A URL-installed item can still reach base-aware files through its
  `registryDependencies`: bare names resolve against `@shadcn` with the
  host's style, and `@namespace/...` names resolve through the namespace
  config, `{style}` included
  ([`resolver.ts` L428-L470](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/resolver.ts#L428-L470)).
  So a URL item could be a thin pointer to `@<namespace>/emoji-feedback-impl`.
  It would only resolve if the namespace can be found in one of those three
  places.
- `registry:base` items with a `config` block pin a base, but only when a
  project is initialised from them
  ([registry examples](https://ui.shadcn.com/docs/registry/examples);
  [July 2026 changelog](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default):
  "Ship a `registry:base` config if you want to pin a specific library").
  They do not help `add` into an existing project.
- `meta` is a free `Record<string, any>` on every item
  ([`schema.ts` L192](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/registry/src/registry/schema.ts#L192)).
  I found no CLI code that reads `meta` to choose files, so it cannot carry
  per-base variants.

## 5. Popularity and maintenance

**What it teaches:** the owner is right for new shadcn projects and for the
unified packages. Radix still has the larger installed base, counted through
its per-component packages.

Weekly downloads, 2026-11-26 to 2026-12-02, from
`https://api.npmjs.org/downloads/point/last-week/<package>`:

| Package                                | Weekly downloads |
| -------------------------------------- | ---------------- |
| `@base-ui/react`                       | 29,885,031       |
| `radix-ui` (unified)                   | 27,379,851       |
| `@radix-ui/react-radio-group`          | 57,265,258       |
| `@radix-ui/react-dialog`               | 94,985,261       |
| `@base-ui-components/react` (old name) | 604,868          |
| `react-aria-components`                | 7,799,115        |
| `@ui-sdk/react`                        | 1,149,624        |

Monthly totals from `https://api.npmjs.org/downloads/range/2025-11-01:2026-12-02/<package>`
show `@base-ui/react` passing `radix-ui` in November 2026 (127.6M against
118.5M), after trailing every month before. The `@radix-ui/react-*` numbers
include transitive installs through `radix-ui` and through other libraries,
so they overstate direct choice. All npm figures count CI and mirror
installs.

- shadcn's position: "Starting today, Base UI is the default component
  library in shadcn/ui", "Projects created on shadcn/create now pick Base UI
  over Radix 2 to 1", and "Radix is not being deprecated... every update and
  new component will ship for both libraries"
  ([July 2026 changelog](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)).
  React Aria became a third base on 2026-07-17
  ([changelog](https://ui.shadcn.com/docs/changelog/2026-07-react-aria)).
  The code matches: `init` defaults to `base`, and a project without a style
  is treated as `base` (section 1).
- Radix releases (npm registry `time` field): `radix-ui` 1.8.1 on
  2026-10-12, 1.8.0 on 2026-10-12, 1.7.0 on 2026-10-05, 1.6.7 on 2026-07-24.
  `@radix-ui/react-radio-group` 1.5.1 on 2026-10-12. Latest commit on
  `radix-ui/primitives` is
  [`eb3a2b7`](https://github.com/radix-ui/primitives/commit/eb3a2b7091293e27df8f9ba906632d8daa3d81a3)
  on 2026-10-14, seven weeks before this note. Not archived, 314 open issues
  (GitHub API).
- Base UI releases: `@base-ui/react` 1.9.0 on 2026-10-09, 1.8.0 on
  2026-09-04, 1.7.0 on 2026-08-04, 1.6.0 on 2026-06-18, a monthly minor.
  Latest commit
  [`47af374`](https://github.com/mui/base-ui/commit/47af3741b7893ce16ec7035a7ed4f755d618d39c)
  on 2026-12-03.

## 6. Radio group keyboard and forms: Radix and Base UI

**What it teaches:** both libraries implement the WAI-ARIA radio pattern the
same way. Arrow keys move focus and check the radio, Space checks, Enter does
nothing. Either would behave the same as a native radio group.

The [APG radio pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)
says arrow keys "move focus to the next radio button in the group, uncheck
the previously focused button, and check the newly focused button", wrapping
at the ends.

| Behaviour        | Radix `RadioGroup`                                                                                                                                                                                                                                                                                                                                                                                                                                         | Base UI `RadioGroup` + `Radio`                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Item element     | `<button type="button" role="radio">` ([radio.tsx L136-L138](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio.tsx#L136-L138))                                                                                                                                                                                                                                                     | `<span role="radio" aria-checked>` by default; `nativeButton` + `render={<button />}` for a button ([RadioRoot.tsx L50, L131-L135](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio/root/RadioRoot.tsx#L131-L135); [docs](https://base-ui.com/react/components/radio-group))                                                                                       |
| Arrow keys check | Yes: roving focus moves focus, then the item clicks itself on focus if an arrow key is down ([radio-group.tsx L196-L240](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L196-L240))                                                                                                                                                                                   | Yes: the group marks an arrow keydown, then the focused radio clicks its hidden input ([RadioGroup.tsx L241-L245](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio-group/RadioGroup.tsx#L241-L245), [RadioRoot.tsx L161-L172](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio/root/RadioRoot.tsx#L161-L172)) |
| Wraps            | `loop = true` by default ([L77](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L77))                                                                                                                                                                                                                                                                                  | `loopFocus = true` by default in the composite root ([useCompositeRoot.ts L77](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/internals/composite/root/useCompositeRoot.ts#L77))                                                                                                                                                                                       |
| Enter            | Prevented ([L225-L229](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L225-L229))                                                                                                                                                                                                                                                                                     | Prevented ([RadioRoot.tsx L140-L146](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio/root/RadioRoot.tsx#L140-L146))                                                                                                                                                                                                                                               |
| Home / End       | Move focus without checking ([roving-focus-group.tsx L351-L360](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/roving-focus/src/roving-focus-group.tsx#L351-L360))                                                                                                                                                                                                                                    | Disabled (`enableHomeAndEndKeys={false}`, [RadioGroup.tsx L262](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio-group/RadioGroup.tsx#L262))                                                                                                                                                                                                                       |
| Form submission  | Hidden `<input type="radio">` per item, rendered only inside a `<form>` (or with `form`); also resets on form reset ([radio.tsx L76-L78](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio.tsx#L76-L78), [radio-group.tsx L93-L102](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L93-L102)) | Hidden `<input type="radio" name>` per radio, always rendered; value serialised; integrates with Base UI `Field` and `Form` validation ([RadioRoot.tsx L187-L200](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio/root/RadioRoot.tsx#L187-L200))                                                                                                                  |
| Change callback  | `onValueChange(value: string)` ([L43](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L43))                                                                                                                                                                                                                                                                            | `onValueChange(value: Value, eventDetails)`, generic value ([RadioGroup.tsx L325](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio-group/RadioGroup.tsx#L325))                                                                                                                                                                                                     |

Both end up doing what a native `<input type="radio">` group already does:
check on arrow, submit `name=value`, reset with the form.

## 7. Recommendation

**What it teaches:** a third-party widget cannot rely on the host's base the
way shadcn's own items do, but it can rely on the host's icon library. So own
the radio group and borrow the icons.

### Base: (d) native radio inputs, no primitive dependency

- **(a) Depend on one base.** Works through every install path, because the
  dependency is just an npm package. The cost is a second primitive library
  in any host on another base. That is about half of hosts today whichever
  we pick, plus every React Aria host. It also reverses the "inherits the
  host" promise.
- **(b) Two items selected by `{style}`.** Possible, and it is the documented
  route (section 4). But it only works for namespaced installs. A URL
  install, a copy from our docs, or an agent pasting the file gets whichever
  variant we serve by default. It doubles the widget source and tests, and
  still needs a third answer for `aria` and `ui-sdk` hosts. Worth it only if
  we ever need a primitive we cannot write ourselves.
- **(c) Hand-rolled ARIA radio group.** `role="radiogroup"`, buttons with
  `role="radio"` and `aria-checked`, roving `tabIndex`, arrow keys that move
  and check, Space checks, a hidden input for forms. About 50 lines, but we
  would own focus edge cases that the browser already solves.
- **(d) Native `<input type="radio">`, visually hidden, inside a `<label>`
  that holds the face.** The browser supplies grouping by `name`, arrow-key
  move-and-check, Tab into the checked radio, Space, form submission, form
  reset and `required`. Styling hangs off `:checked` and `:focus-visible`
  through `has-[...]` or `peer-*`. No dependency, identical in every base,
  survives every install path, and the 44px target is the label. This is the
  recommendation. The widget's confirm step already covers the fact that
  arrow keys check a face, which is also true of both libraries.

Keep the public API (`value`, `onValueChange`, `name`) so a host that wraps
the widget in its own form sees the same contract it would get from either
library.

### Icons: `IconPlaceholder` for faces and the check, `glyphs` as the override

- **Use shadcn's icon transform.** It is the only way to adopt the host
  library automatically, and section 4 shows it runs on our files whether
  installed by URL or namespace. Write every library's name on each
  placeholder, list no icon package in `dependencies` (shadcn's own items
  list none), and type the file `registry:ui`.
- **Face names**, read from each package's type definitions on the research
  date (npm tarballs: `lucide-react` 1.87.0, `@tabler/icons-react` 3.55.0,
  `@hugeicons/core-free-icons` 4.4.0, `@phosphor-icons/react` 2.1.10,
  `@remixicon/react` 4.9.0):

  | Face (value)  | lucide      | tabler          | hugeicons     | phosphor          | remixicon              |
  | ------------- | ----------- | --------------- | ------------- | ----------------- | ---------------------- |
  | Angry (1)     | `AngryIcon` | `IconMoodAngry` | `AngryIcon`   | `SmileyAngryIcon` | `RiEmotionUnhappyLine` |
  | Sad (2)       | `FrownIcon` | `IconMoodSad`   | `SadIcon`     | `SmileySadIcon`   | `RiEmotionSadLine`     |
  | Neutral (3)   | `MehIcon`   | `IconMoodEmpty` | `NeutralIcon` | `SmileyMehIcon`   | `RiEmotionNormalLine`  |
  | Happy (4)     | `SmileIcon` | `IconMoodSmile` | `SmileIcon`   | `SmileyIcon`      | `RiEmotionHappyLine`   |
  | Delighted (5) | `LaughIcon` | `IconMoodHappy` | `LaughIcon`   | `SmileyWinkIcon`  | `RiEmotionLaughLine`   |
  | Confirm check | `CheckIcon` | `IconCheck`     | `Tick02Icon`  | `CheckIcon`       | `RiCheckLine`          |

  Lucide, tabler and hugeicons have a direct match for all five faces.
  Phosphor has no laughing face and Remix Icon has no angry face, so those
  two cells are stand-ins to check by eye. The check row copies shadcn's own
  checkbox.

- **Known failure.** If the host's `iconLibrary` is not one of the five
  (Tailwind v3 `new-york` projects default to `radix`; any custom value), the
  transform returns early. The placeholders and their import stay, and the
  import points at a module the host does not have, so the build breaks. The
  same happens if someone copies the raw registry source by hand. Mitigations:
  publish the lucide-transformed file for manual copying (shadcn's build does
  this for its own docs with `applyIconTransform`,
  [`build-registry.mts` L1535-L1560](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/scripts/build-registry.mts#L1535-L1560)),
  and state the supported `iconLibrary` values in the item `description`
  and docs.
- **`glyphs` stays the escape hatch.** Emoji, an image, or the host's own icon
  elements replace the faces. It is the clean fallback for a host that wants
  emoji or uses an icon set shadcn does not know.
- **Alternatives considered.** Inline SVG faces never break and look the same
  everywhere, but never match a tabler, phosphor or hugeicons host. Emoji
  defaults never break but clash with the quiet line look. Faces as required
  children push work onto every host. Two placeholder-free tricks (a local
  `function IconPlaceholder` fallback, or shipping a second
  `icon-placeholder.tsx` file) fix the failure above, but leave dead code or
  an orphan file in every supported host. I would not ship either.

### Code sketch

Source in `packages/widgets` (the import path only needs to contain
`icon-placeholder`; L274-L283 of `transform-icons.ts` remove it at install).
Our monorepo needs its own dev `IconPlaceholder` at that path, which the
registry adapter leaves out of the item.

```tsx
import { IconPlaceholder } from "@/components/icon-placeholder";

const FACES = [
  {
    value: "1",
    label: "Angry",
    icon: (
      <IconPlaceholder
        lucide="AngryIcon"
        tabler="IconMoodAngry"
        hugeicons="AngryIcon"
        phosphor="SmileyAngryIcon"
        remixicon="RiEmotionUnhappyLine"
        aria-hidden="true"
        className="size-6"
      />
    ),
  },
  // Sad, Neutral, Happy, Delighted: same shape, names from the table above.
] as const;

function Faces({ name, value, onValueChange, glyphs }: FacesProps) {
  return (
    <div role="radiogroup" aria-label="How was this?" className="flex gap-1">
      {FACES.map((face, index) => (
        <label
          key={face.value}
          className="relative grid size-11 place-items-center rounded-md has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
        >
          <input
            type="radio"
            name={name}
            value={face.value}
            checked={value === face.value}
            onChange={() => onValueChange(face.value)}
            aria-label={face.label}
            className="sr-only"
          />
          {glyphs?.[index] ?? face.icon}
        </label>
      ))}
    </div>
  );
}
```

What a tabler host receives after `add`:

```tsx
import { IconMoodAngry, IconMoodSad, IconMoodEmpty, IconMoodSmile, IconMoodHappy } from "@tabler/icons-react"

    icon: <IconMoodAngry aria-hidden="true" className="size-6" />,
```

Keep placeholders self-closing, with string-literal names. An expression
name such as `lucide={x}` is only accepted where the placeholder is a JSX
child (L87-L93).

`bun run check-registry` should install the built item into fixtures with
`iconLibrary` set to each of the five libraries, and to `radix`, then
type-check, so the supported range is proven rather than assumed.

## What I could not verify

- The first shadcn CLI version with the `IconPlaceholder` transform. The CLI
  changelog shows `registry:base` and `shadcn create` in 3.6.0 and phosphor
  in 3.6.2 ([`S/packages/shadcn/CHANGELOG.md`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/packages/shadcn/CHANGELOG.md)),
  so hosts on CLI 3.6 or later should be safe, but I did not find the commit
  that added the transform.
- Native radio arrow-key behaviour in each browser. Section 7 relies on
  standard platform behaviour; I did not test it here. The verify skill
  should check Chrome, Safari and Firefox before shipping.
- Whether the five face icons look alike across libraries, especially the
  phosphor and remixicon stand-ins. Only names were checked.
- The `ui-sdk` base. It exists in source and the registry serves
  `ui-sdk-nova`, but neither the CLI docs (`--base` lists `base, radix, aria`)
  nor the changelog mention it.
- Whether the 21 `{style}` registries in the directory actually serve
  different files per base. One spot check (diceui) served the same
  dependencies for `base-nova`, `radix-nova` and `new-york-v4`.
- Radix's plans. I found no first-party statement about Radix's future
  beyond shadcn's "not being deprecated"; the seven-week commit gap is a
  measurement, not a status.
