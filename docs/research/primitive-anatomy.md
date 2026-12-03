# Primitive anatomy

Dated 2026-12-03. How the best React primitives are built, read from their
source and official docs, so the emoji widget can be rebuilt as one. Every
GitHub link is pinned to the commit that was read:

- shadcn/ui [`7850282`](https://github.com/shadcn-ui/ui/tree/785028269797bb650d76465df23536869651bf3b)
- Sonner [`8e4662b`](https://github.com/emilkowalski/sonner/tree/8e4662b39255120b62138312058f5d77c0139a5e)
- Vaul [`3e97aac`](https://github.com/emilkowalski/vaul/tree/3e97aac6a38e4481bade71d7233ed6002e80f9b0)
- Radix Primitives [`eb3a2b7`](https://github.com/radix-ui/primitives/tree/eb3a2b7091293e27df8f9ba906632d8daa3d81a3)
- Base UI [`47af374`](https://github.com/mui/base-ui/tree/47af3741b7893ce16ec7035a7ed4f755d618d39c)
- React Aria [`77e0261`](https://github.com/adobe/react-spectrum/tree/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62)

Line counts come from those files. Registry facts come from the JSON that
`ui.shadcn.com` serves today.

## Where Sentimeter starts

Today `emoji-feedback` is one file that depends on a `feedback-system` registry
item of 17 files, so an install writes 18 files, about 2,660 lines, plus the
shadcn `button`, `textarea` and `label` ([registry.json](../../apps/registry/registry.json),
[emoji-feedback.tsx](../../packages/widgets/src/emoji-feedback.tsx)). The
17 files split one widget into `core/` hooks, `compound/` parts, a design
system and types. The sources below show that none of the reference primitives
ship like that.

## 1. shadcn Sidebar

**What it teaches:** a complex component can be one open file. It holds the
state, the parts and the styling hooks, and leans on other one-file
primitives for everything else. Product-specific composition lives in blocks,
not in the primitive.

### Files, dependencies, size

- Source: [`new-york-v4/ui/sidebar.tsx`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx), **726 lines**.
- Registry item: [`_registry.ts` L460](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/_registry.ts#L460) and the served [sidebar.json](https://ui.shadcn.com/r/styles/new-york-v4/sidebar.json). It lists **one file**, `ui/sidebar.tsx`.
- npm dependencies: `radix-ui`, `class-variance-authority`, `lucide-react`.
- Registry dependencies: `button`, `separator`, `sheet`, `tooltip`, `input`, `use-mobile`, `skeleton`. Each is itself a single file ([button.json](https://ui.shadcn.com/r/styles/new-york-v4/button.json) 64 lines, [sheet.json](https://ui.shadcn.com/r/styles/new-york-v4/sheet.json) 143, [tooltip.json](https://ui.shadcn.com/r/styles/new-york-v4/tooltip.json) 57, [use-mobile.json](https://ui.shadcn.com/r/styles/new-york-v4/use-mobile.json) a 20-line `matchMedia` hook at 768px).
- So `shadcn add sidebar` writes **at most 8 files** in a fresh project (1 + 7), and usually just 1, because most apps already have the shared primitives. The dependencies are general-purpose building blocks, not private helpers split out of the sidebar.
- The registry item also carries theme tokens (`cssVars`) so the install adds the `--sidebar-*` variables.
- shadcn now ships the same component per base library: [`bases/radix`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/radix/ui/sidebar.tsx), [`bases/base`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/bases/base/ui/sidebar.tsx) (uses Base UI `useRender` instead of `Slot`) and `bases/aria`, each still one file.

### Exported parts

24 exports ([L701-L726](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L701-L726)): `SidebarProvider`, `Sidebar`,
`SidebarTrigger`, `SidebarRail`, `SidebarInset`, `SidebarInput`,
`SidebarHeader`, `SidebarFooter`, `SidebarSeparator`, `SidebarContent`,
`SidebarGroup`, `SidebarGroupLabel`, `SidebarGroupAction`,
`SidebarGroupContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`,
`SidebarMenuAction`, `SidebarMenuBadge`, `SidebarMenuSkeleton`,
`SidebarMenuSub`, `SidebarMenuSubItem`, `SidebarMenuSubButton`, and the hook
`useSidebar`.

Most parts are 10 lines: a semantic element (`ul`, `li`, `main`, `button`),
a `data-slot`, default classes merged with `cn`, and `...props` spread last
([SidebarMenu L454](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L454)).
Only `SidebarProvider`, `Sidebar` and `SidebarMenuButton` contain logic.

### How state works

All in [`SidebarProvider` L56-L152](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L56-L152):

- **Controlled or uncontrolled.** Props `defaultOpen = true`, `open`, `onOpenChange`. Internal state is used unless `open` is passed (`const open = openProp ?? _open`), and `setOpen` calls `onOpenChange` when given.
- **Persistence.** Every `setOpen` writes a `sidebar_state` cookie with a 7-day max age ([L28-L29](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L28-L29), [L86](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L86)). Reading it back into `defaultOpen` is left to the app; the current docs page does not mention it.
- **Keyboard shortcut.** A window `keydown` listener toggles on Cmd/Ctrl + `b` ([L97-L110](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L97-L110)).
- **Mobile.** `useIsMobile()` switches `Sidebar` to a `Sheet` with its own `openMobile` state, and adds a screen-reader-only `SheetTitle` ([L183-L206](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L183-L206)). `toggleSidebar` picks the right state for the device.
- **Context.** One memoised context value exposes `state`, `open`, `setOpen`, `openMobile`, `setOpenMobile`, `isMobile`, `toggleSidebar`. `useSidebar` throws outside the provider ([L47-L54](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L47-L54)).
- **Constants are the config.** Width, icon width, mobile width, cookie name and shortcut key are top-of-file constants ([L28-L33](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L28-L33)). The docs tell you to edit them, because you own the file ([docs: Width](https://ui.shadcn.com/docs/components/radix/sidebar)).

### How styling hooks work

- **`data-slot`** on every element (`sidebar-wrapper`, `sidebar-gap`, `sidebar-container`, `sidebar-menu-button` ...), so hosts can target any part from CSS.
- **State as data attributes.** The outer `Sidebar` element sets `data-state` (`expanded`/`collapsed`), `data-collapsible` (`offcanvas`/`icon`/empty), `data-variant` and `data-side` ([L209-L216](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L209-L216)). A comment says why: "This makes it easier to style the sidebar with Tailwind classes" ([L112-L113](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L112-L113)).
- **group / peer selectors.** That element is `group peer`, so descendants read state with `group-data-[collapsible=icon]:hidden` and the sibling `SidebarInset` reads it with `peer-data-[variant=inset]:m-2`. Named groups scope nested state: `group/menu-item`, `peer/menu-button`, then `peer-data-[active=true]/menu-button:...` on the badge and action ([L476-L496](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L476-L496), [L548-L600](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L548-L600)). The wrapper even uses `has-data-[variant=inset]:bg-sidebar` to react to a child ([L142](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L142)).
- **CSS variables.** The provider sets `--sidebar-width` and `--sidebar-width-icon` inline, merged with the host `style`, so one sidebar can be resized without editing the file. Colours come from `--sidebar`, `--sidebar-accent`, `--sidebar-ring` and friends ([docs: Theming](https://ui.shadcn.com/docs/components/radix/sidebar)).
- **cva variants** only where a part has real visual options: `sidebarMenuButtonVariants` with `variant` (`default`, `outline`) and `size` (`sm`, `default`, `lg`), mirrored to `data-size` so siblings can position against it.
- **asChild** on the parts most likely to become links (`SidebarMenuButton`, `SidebarGroupLabel`, actions), via Radix `Slot`.
- **Options vs composition.** Behaviour is chosen with a few enum props (`side`, `variant`, `collapsible`); content is always children. `SidebarMenuButton` takes a `tooltip` that is a string for the common case or full `TooltipContent` props for the rest.

### How the docs teach it

The [Sidebar docs](https://ui.shadcn.com/docs/components/radix/sidebar)
([source](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/content/docs/components/radix/sidebar.mdx))
run in a fixed order:

1. One line on why it exists: "Sidebars are one of the most complex components to build."
2. Install, then a two-file usage example (`layout.tsx` plus your own `app-sidebar.tsx`).
3. **Composition**: an ASCII tree of every part in nesting order.
4. **Structure**: one sentence per main part, plus a labelled diagram image.
5. One section per part, each with a props table and a short example.
6. Controlled usage, theming variables, styling tips that use the data attributes, RTL, and a changelog of diffs to apply to an older copy.

The [Sidebar blocks](https://ui.shadcn.com/blocks/sidebar) are 16 full
layouts, `sidebar-01` to `sidebar-16`
([source](https://github.com/shadcn-ui/ui/tree/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/blocks)).
Each is a page plus app-level parts such as `nav-main.tsx`, `nav-user.tsx` and
`team-switcher.tsx`, and depends on `sidebar` like any other primitive
([sidebar-07.json](https://ui.shadcn.com/r/styles/new-york-v4/sidebar-07.json):
"A sidebar that collapses to icons", 6 files). The many-file installs exist,
but they are blocks: example compositions you are meant to rewrite. The
primitive stays one file.

### What makes it feel well thought out

- One owner of state, one context, everything else is presentation.
- State is visible in the DOM, so styling never needs JavaScript.
- Defaults look finished, and every value you might change is a constant, a CSS variable or a `className`.
- Desktop and mobile are one API; the component swaps the surface.
- Small accessibility details are built in: `sr-only` labels on the trigger, a screen-reader title on the mobile sheet, enlarged hit areas on small actions (`after:-inset-2`).

Not everything is worth copying. The sidebar animates `width`, `left` and
`right` ([L221](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L221),
[L232](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L232)),
which our motion rule forbids. The docs mention a `--sidebar-width-mobile`
variable that the file never reads, and the served registry item still ships
HSL `--sidebar-background` tokens while the docs theme with OKLCH `--sidebar`.
Even the gold standard drifts, which is why a single file with fewer moving
parts is easier to keep honest.

## 2. Other shadcn components with state or variants

**What they teach:** a heavy engine goes in an npm dependency; the registry file
is a thin, styled, composable layer over it. Every one is a single file.

| Component                                                                                                                                      | Files | npm deps               | Registry deps        | Lines | Pattern                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------------------- | -------------------- | ----- | --------------------------------------------------------------- |
| [toggle-group](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/toggle-group.tsx) | 1     | `radix-ui`             | `toggle`             | 83    | Wraps Radix; context passes `variant`/`size`/`spacing` to items |
| [field](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/field.tsx)               | 1     | none                   | `label`, `separator` | 248   | Pure composition; layout driven by `data-slot` and `has-[]`     |
| [input-otp](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/input-otp.tsx)       | 1     | `input-otp`            | none                 | 76    | Styled slots read the library's context                         |
| [carousel](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/carousel.tsx)         | 1     | `embla-carousel-react` | `button`             | 241   | Provider + `useCarousel` hook, like Sidebar                     |

Registry entries: [`_registry.ts`](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/registry/new-york-v4/ui/_registry.ts)
(toggle-group L637, field L250, input-otp L305, carousel L126).

- **Toggle group** owns no state. Radix holds `value`/`onValueChange`; shadcn adds `variant`, `size` and `spacing`, written to `data-variant`, `data-size`, `data-spacing` and a `--gap` variable. Items read the group's variant from a small context so you set it once, and corner rounding is pure CSS (`data-[spacing=0]:first:rounded-l-md`).
- **Field** has no JavaScript state at all. `Field` is `role="group"` with a cva `orientation` variant (`vertical`, `horizontal`, `responsive`). Children are found by slot (`has-[>[data-slot=field-content]]`), and responsive layout uses a container query (`@md/field-group`). `FieldError` is `role="alert"` and accepts either children or an `errors` array, deduplicated. It is the closest shadcn analogue to "a choice plus an optional note".
- **Input OTP** is four parts. `InputOTPSlot` takes an `index` and reads `char`, `isActive` and `hasFakeCaret` from the library's `OTPInputContext`, then exposes `data-active` for styling.
- **Carousel** copies the Sidebar recipe: `Carousel` creates the Embla instance, puts it in context, handles arrow keys, sets `role="region"` and `aria-roledescription="carousel"`, and hands the raw API out through `setApi`. `CarouselPrevious`/`CarouselNext` read `canScrollPrev`/`canScrollNext` from `useCarousel()`.

## 3. Sonner and Vaul

**What they teach:** keep the engine in a package with a tiny surface, make the
common case one call, and add escape hatches instead of options for every
look.

### Sonner

- Source: 6 files in [`src/`](https://github.com/emilkowalski/sonner/tree/8e4662b39255120b62138312058f5d77c0139a5e/src): `index.tsx` (900 lines), `state.ts` (364), `types.ts` (200), `assets.tsx` (122), `hooks.tsx` (15), `styles.css` (729). No runtime dependencies, only React peers ([package.json](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/package.json)).
- Public API: `toast`, `Toaster`, `useSonner` and types ([index.tsx L899](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/src/index.tsx#L899)). The README is two steps: add `<Toaster />`, then call `toast()` from anywhere ([README](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/README.md)).
- `toast()` needs no provider or hook because state is a module-level observer, `ToastState = new Observer()` ([state.ts L326](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/src/state.ts#L326)). Variants are methods on the same function: `toast.success`, `.error`, `.warning`, `.info`, `.loading`, `.promise`, `.custom`, `.dismiss` ([L350-L364](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/src/state.ts#L350-L364)).
- **Options vs composition.** Placement and behaviour are `Toaster` props (`position`, `expand`, `visibleToasts`, `duration`, `hotkey`, `theme`, `richColors`, `toastOptions`). Content is per call (`description`, `action`, `cancel`, `icon`). For anything else there are three escape hatches: `toast.custom(jsx)`, `unstyled`, and a `classNames` map with a key per part ([types.ts](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/src/types.ts)).
- Styling hooks are data attributes: `data-type`, `data-mounted`, `data-expanded`, `data-front`, `data-swiping`, `data-styled` and more. The container is a `<section aria-live="polite">` labelled with the hotkey ([index.tsx L786](https://github.com/emilkowalski/sonner/blob/8e4662b39255120b62138312058f5d77c0139a5e/src/index.tsx#L786)).
- shadcn's [sonner.json](https://ui.shadcn.com/r/styles/new-york-v4/sonner.json) is 1 file, 41 lines, depending on `sonner` and `next-themes`. The engine never lands in your repo.

### Vaul

- Source: 13 files in [`src/`](https://github.com/emilkowalski/vaul/tree/3e97aac6a38e4481bade71d7233ed6002e80f9b0/src). `index.tsx` is 1,148 lines; the rest are focused hooks (`use-snap-points`, `use-prevent-scroll`, `use-position-fixed`, `use-scale-background`, `use-controllable-state`) and `style.css`. Its one dependency is `@radix-ui/react-dialog` ([package.json](https://github.com/emilkowalski/vaul/blob/3e97aac6a38e4481bade71d7233ed6002e80f9b0/package.json)). The README now says the repo is unmaintained.
- Public API is one namespace, `Drawer`, with `Root`, `NestedRoot`, `Content`, `Overlay`, `Portal`, `Handle`, and four parts passed straight through from Radix Dialog: `Trigger`, `Close`, `Title`, `Description` ([index.tsx L1137](https://github.com/emilkowalski/vaul/blob/3e97aac6a38e4481bade71d7233ed6002e80f9b0/src/index.tsx#L1137)). Emil only wrote the parts that differ from a dialog.
- **Options vs composition.** Gesture physics are `Root` props (`snapPoints`, `direction`, `dismissible`, `closeThreshold`, `modal`, `handleOnly`, `shouldScaleBackground`) next to the standard `open`/`defaultOpen`/`onOpenChange` ([`DialogProps` L50](https://github.com/emilkowalski/vaul/blob/3e97aac6a38e4481bade71d7233ed6002e80f9b0/src/index.tsx#L50)). Layout and content are parts.
- Controlled state reuses Radix's hook, copied in with a comment crediting the source ([use-controllable-state.ts](https://github.com/emilkowalski/vaul/blob/3e97aac6a38e4481bade71d7233ed6002e80f9b0/src/use-controllable-state.ts)). State is exposed as `data-vaul-*` attributes (`data-vaul-drawer-direction`, `data-vaul-snap-points` ...).
- shadcn's [drawer.json](https://ui.shadcn.com/r/styles/new-york-v4/drawer.json): 1 file, 135 lines, over `vaul`.

### How Emil keeps the surface small

- Reuse a mature primitive for semantics (Radix Dialog) and only add the new behaviour.
- One entry point per concept: a function for imperative use, a component for placement.
- Sensible defaults for every option, so the first call has no arguments.
- Escape hatches (`custom`, `unstyled`, `classNames`) instead of a prop per visual tweak.
- Internal files can be many, because users never install them; they install a package.

## 4. Radix, Base UI and React Aria anatomy

**What they teach:** a shared vocabulary. Parts named Root and Item, the
`value` / `defaultValue` / change-handler trio, a way to swap the rendered
element, state written to data attributes, and WAI-ARIA keyboard behaviour
included for free.

### Radix RadioGroup

- Parts: `Root`, `Item`, `Indicator` ([index.ts](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/index.ts)). Source is [`radio-group.tsx`](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx) (354 lines) plus [`radio.tsx`](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio.tsx) (402).
- Root props: `value`, `defaultValue`, `onValueChange`, `name`, `form`, `required`, `disabled`, `orientation`, `dir`, `loop` ([L52-L63](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L52-L63)), backed by `useControllableState`.
- Accessibility: Root renders `role="radiogroup"` with `aria-required` and `aria-orientation`; each item is `role="radio"` with `aria-checked`. A hidden "bubble" input makes it submit with native forms. Docs: "Adheres to the Radio Group WAI-ARIA design pattern and uses roving tabindex" ([radix-ui.com](https://www.radix-ui.com/primitives/docs/components/radio-group)).
- Keyboard: arrow keys move focus **and check** the next item; Enter is blocked, as WAI-ARIA asks ([L201-L235](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio-group.tsx#L201-L235)).
- Styling: `data-state="checked" | "unchecked"` and `data-disabled` ([radio.tsx L138-L141](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/radio-group/src/radio.tsx#L138-L141)).

### Radix ToggleGroup

- Parts: `Root`, `Item` ([toggle-group.tsx](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/toggle-group/src/toggle-group.tsx), 328 lines). `type="single"` takes a string value, `type="multiple"` an array.
- With `type="single"` the root renders `role="radiogroup"` and items `role="radio"` with `aria-checked` ([L47](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/toggle-group/src/toggle-group.tsx#L47), [L298](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/toggle-group/src/toggle-group.tsx#L298)). Multiple is `role="toolbar"`.
- Differences from RadioGroup that matter for a face picker: arrows only move focus, Space or Enter selects, pressing the selected item clears the value to `""` ([L110](https://github.com/radix-ui/primitives/blob/eb3a2b7091293e27df8f9ba906632d8daa3d81a3/packages/react/toggle-group/src/toggle-group.tsx#L110)), and there is no `name` or hidden input, so it does not join a native form ([docs keyboard table](https://www.radix-ui.com/primitives/docs/components/toggle-group)).

### Radix asChild

"All Radix primitive parts that render a DOM element accept an `asChild`
prop. When `asChild` is set to true, Radix will not render a default DOM
element, instead cloning the part's child and passing it the props and
behavior required to make it functional." Your component must forward `ref`
and spread props ([Composition guide](https://www.radix-ui.com/primitives/docs/guides/composition)).

### Base UI RadioGroup and ToggleGroup

- RadioGroup anatomy is `<RadioGroup><Radio.Root><Radio.Indicator /></Radio.Root></RadioGroup>` ([docs](https://base-ui.com/react/components/radio-group)). Its first usage guideline: "Form controls must have an accessible name."
- Props: `value`, `defaultValue`, `onValueChange(value, eventDetails)`, plus `name`, `required`, `readOnly`, `disabled`. The value is generic, not just a string, and a change can be cancelled through `eventDetails` ([RadioGroup.tsx L282-L325](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio-group/RadioGroup.tsx#L282-L325), [L83-L86](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio-group/RadioGroup.tsx#L83-L86)). Root is `role="radiogroup"`.
- Data attributes on each radio: `data-checked`, `data-unchecked`, `data-disabled`, `data-readonly`, `data-required`, `data-valid`, `data-invalid`, `data-touched`, `data-dirty`, `data-filled`, `data-focused` ([RadioRootDataAttributes.ts](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/radio/root/RadioRootDataAttributes.ts)).
- `Radio.Root` renders a `<span>` by default so an enclosing `<label>` works; use `nativeButton render={<button />}` with sibling labels ([docs](https://base-ui.com/react/components/radio-group)).
- ToggleGroup is a single part with a `multiple` flag ([docs](https://base-ui.com/react/components/toggle-group)). Unlike Radix single mode, it always renders `role="group"` with pressed toggles ([ToggleGroup.tsx L96](https://github.com/mui/base-ui/blob/47af3741b7893ce16ec7035a7ed4f755d618d39c/packages/react/src/toggle-group/ToggleGroup.tsx#L96)), so it is not radio semantics.
- **render prop instead of asChild.** "Use the `render` prop to compose a Base UI part with your own React components." It accepts an element or a function, props are merged, and nesting composes several parts ([Composition handbook](https://base-ui.com/react/handbook/composition)).
- **Style hooks**: `className` can be a function of state, components expose data attributes "designed for styling their states", plus CSS variables ([Styling handbook](https://base-ui.com/react/handbook/styling)).

### React Aria RadioGroup

- `RadioGroup` with `Radio` children; `value` or `defaultValue` plus `onChange` (not `onValueChange`), `name` and `isRequired` for forms ([docs](https://react-spectrum.adobe.com/react-aria/RadioGroup.html)).
- Each radio is a `<label>` around a visually hidden native `<input>`, so the browser supplies radio semantics ([RadioGroup.tsx L498-L513](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/react-aria-components/src/RadioGroup.tsx#L498-L513)).
- State attributes: `data-selected`, `data-pressed`, `data-hovered`, `data-focused`, `data-focus-visible`, `data-disabled`, `data-readonly`, `data-invalid`, `data-required`. The docs call them "like custom pseudo classes" that "work consistently between mouse, touch, and keyboard" ([Styling](https://react-spectrum.adobe.com/react-aria/styling.html)).
- `className` and children accept render props such as `({isSelected, isFocusVisible}) => ...`; repeated children are told apart with a `slot` prop ([Styling](https://react-spectrum.adobe.com/react-aria/styling.html)).

### The shared conventions

| Concern       | Radix                                      | Base UI                                       | React Aria                            |
| ------------- | ------------------------------------------ | --------------------------------------------- | ------------------------------------- |
| Parts         | `Root`, `Item`, `Indicator`                | `RadioGroup`, `Radio.Root`, `Radio.Indicator` | `RadioGroup`, `Radio`                 |
| State trio    | `value` / `defaultValue` / `onValueChange` | same, plus `eventDetails`                     | `value` / `defaultValue` / `onChange` |
| Swap element  | `asChild`                                  | `render`                                      | render props, `slot`                  |
| Selected attr | `data-state="checked"`                     | `data-checked`                                | `data-selected`                       |
| Forms         | hidden input, `name`                       | hidden input, `name`                          | native input, `name`                  |

## 5. shadcn's stated principles

**What it teaches:** shadcn is a way to distribute code you own, so the unit is
a readable file, not a package API.

From the [introduction](https://ui.shadcn.com/docs)
([source](https://github.com/shadcn-ui/ui/blob/785028269797bb650d76465df23536869651bf3b/apps/v4/content/docs/%28root%29/index.mdx)):

- "This is not a component library. It is how you build your component library."
- **Open Code:** "The top layer of your component code is open for modification."
- **Composition:** "Every component uses a common, composable interface, making them predictable."
- **Distribution:** "A flat-file schema and command-line tool make it easy to distribute components."
- **Beautiful Defaults:** "Carefully chosen default styles, so you get great design out-of-the-box."
- **AI-Ready:** "Open code for LLMs to read, understand, and improve."

On updates: "shadcn/ui follows a headless component architecture. This means
the core of your app can receive fixes by updating your dependencies ... The
topmost layer, i.e., the one closest to your design system, is not coupled with
the implementation of the library."

That sentence is the answer to the 18-file problem. Behaviour that needs fixes
over time belongs in a dependency; the file a host installs is the top layer.

## 6. Synthesis

### Rules the sources share

1. **File budget.** One installed file per primitive. Its registry dependencies are other general-purpose primitives (`button`, `textarea`), never private helpers split from it. Sidebar is 726 lines in one file; the wrappers are 41 to 248.
2. **Heavy logic lives in a package, not the registry.** Sonner, Vaul, Embla, input-otp and Radix all ship as npm dependencies, and the shadcn file is the styled layer. If a feedback engine grows past one file, publish it as a package and install one file on top.
3. **Parts, not configuration.** Export a Root plus small named parts. Each part is a semantic element with `data-slot`, merged `className`, and spread props. Logic sits in the root and at most one or two parts.
4. **Common case in one line.** Sonner's `<Toaster />` + `toast()` and Sidebar's documented two-file setup prove the simple path matters as much as the parts.
5. **State ownership.** The root owns state, offers `value` / `defaultValue` / `onValueChange` for every value a host might control, shares it through one context, and exposes a `use<Name>()` hook that throws outside the root.
6. **Styling hooks.** State goes on the DOM as data attributes (`data-state`, `data-variant`, `data-size`, `data-disabled`). Hosts style with `group-data-*`, `peer-data-*`, `has-*`. Tunable sizes are CSS variables. `cva` only for real visual variants. Config values are named constants at the top.
7. **Element swapping.** `asChild` (Radix bases) or `render` (Base UI bases) on parts a host may turn into links or custom buttons.
8. **Accessibility comes from the primitive.** Build on a radio-group primitive rather than re-implementing roles, roving focus and form submission. Add only what the primitive cannot know: accessible names, `sr-only` labels, a live region for status.
9. **Escape hatches over options.** `classNames`, `unstyled`, `custom` and children beat a prop per visual tweak.
10. **Docs.** One-line purpose, install, minimal usage, a composition tree, one sentence per part, a props table per part, controlled example, theming variables, data-attribute styling tips. Product layouts go in blocks.

### Sketch: a single-file `emoji-feedback.tsx`

The picker is a radio group: five mutually exclusive faces, one optional note,
one submit. Build it on the Radix `RadioGroup` from the `radix-ui` package that
shadcn projects already have. It gives `radiogroup`/`radio` roles, roving
focus, `name`/`required` and a hidden input for native forms. Because arrow
keys check items, choosing a face must never submit; the explicit submit
button (which the widget already has for picks that need no note) keeps that
safe. If arrow-to-select feels wrong once the note appears for low ratings,
Radix `ToggleGroup type="single"` is the fallback: same radio roles, arrows
only move focus, but no form participation.

Registry item: one file, `ui/emoji-feedback.tsx`. npm dependencies
`radix-ui` and `class-variance-authority`. Registry dependencies `button` and
`textarea`. The submit lifecycle (idle, selected, submitting, submitted,
error) becomes one small reducer inside the root. The `feedback-system` item
disappears; star, thumbs and NPS each become their own single file, sharing
nothing but shadcn primitives and the payload shape. Duplicating a 40-line
reducer per widget is the price; shadcn pays the same price, for example by
repeating the `asChild` pattern in every part instead of sharing a helper.

The root keeps today's props (`submit`, `followUp`, `location`, `glyphs`,
`title`, `submitLabel`, the callbacks) so the public API survives. With no
children it renders the default anatomy, so `<EmojiFeedback submit={save} />`
still works; with children the host composes the parts.

```tsx
"use client";
// One file: state, parts, styling hooks. Depends on radix-ui, button, textarea.

const FACES = [/* worst..best, value 1..5, label for aria */] as const;
const NOTE_MAX = 500;

type Status = "idle" | "selected" | "submitting" | "submitted" | "error";

type EmojiFeedbackProps = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  value?: number | null; // controlled face
  defaultValue?: number | null; // uncontrolled face
  onValueChange?: (value: number | null) => void;
  note?: string;
  defaultNote?: string;
  onNoteChange?: (note: string) => void;
  submit?: (payload: RatingPayload) => Promise<void>;
  followUp?: "negative" | "always" | "never";
  location?: string;
  glyphs?: FaceGlyphs;
  layout?: "stacked" | "inline"; // cva variant, mirrored to data-layout
  size?: "sm" | "default";
  disabled?: boolean;
} & WidgetCallbacks<RatingPayload>;

const EmojiFeedbackContext = React.createContext<{
  value: number | null;
  setValue(v: number | null): void;
  note: string;
  setNote(n: string): void;
  status: Status;
  needsNote: boolean;
  submit(): void;
  reset(): void;
} | null>(null);

function useEmojiFeedback() {
  /* throws outside <EmojiFeedback> */
}

function EmojiFeedback({ children, ...props }: EmojiFeedbackProps) {
  // controllable value + note, a reducer for status, then:
  // <form data-slot="emoji-feedback" data-state={status}
  //       data-layout={layout} data-size={size} aria-busy=...>
  //   {children ?? <DefaultAnatomy />}
  // </form>
}

function EmojiFeedbackTitle(props: React.ComponentProps<"p">) {} // labels the faces
function EmojiFeedbackFaces(
  props: React.ComponentProps<typeof RadioGroup.Root>,
) {}
// RadioGroup.Root, aria-labelledby the title, renders five Face items by default
function EmojiFeedbackFace(
  props: React.ComponentProps<typeof RadioGroup.Item>,
) {}
// 44px target, data-state="checked", sr-only label, glyph inside
function EmojiFeedbackNote(props: React.ComponentProps<typeof Textarea>) {}
// renders only when needsNote; data-slot="emoji-feedback-note"
function EmojiFeedbackSubmit(props: React.ComponentProps<typeof Button>) {}
// disabled until a face is chosen; shows pending while submitting
function EmojiFeedbackStatus(props: React.ComponentProps<"div">) {}
// role="status" live region: thanks on success, retry message on error

export {
  EmojiFeedback,
  EmojiFeedbackTitle,
  EmojiFeedbackFaces,
  EmojiFeedbackFace,
  EmojiFeedbackNote,
  EmojiFeedbackSubmit,
  EmojiFeedbackStatus,
  useEmojiFeedback,
};
```

Hosts then style it the way they style the sidebar:
`group-data-[state=submitted]/emoji-feedback:hidden` on the faces,
`data-[state=checked]:bg-accent` on a face, `--emoji-feedback-face-size` to
resize. The docs page follows the Sidebar order: purpose line, install,
default one-liner, composition tree, a sentence per part, props tables,
controlled example, styling tips, and blocks (after-task rating, floating
feedback) that compose the parts.
