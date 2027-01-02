# Sentimeter design system

Sentimeter uses one visual language across its public website, documentation,
product UI, and installable feedback widgets. The default is precise and
shadcn-native: clear type, neutral surfaces, a violet primary, useful space,
and a consistent response to interaction.

The live reference starts at [/design-system](https://try-sentimeter.vercel.app/design-system).
Its eight chapters contain working specimens, the type scale, light/dark
palettes, layout rules, components, and complete product patterns. This file is
the implementation contract for contributors. Runtime values live in source;
update the specimens and this guide when that contract changes.

## Principles

Sentimeter should feel like a quiet developer tool: precise, shadcn-native, and
easy to scan. The product sells trust in an install flow, so visual choices
should reduce doubt rather than decorate the page.

- **Shadcn first.** Use the primitives in `packages/ui`; install missing shadcn
  components instead of creating custom primitives. Use `lucide-react` rather
  than custom SVG icons. Keep widget examples close to how they look after
  installation in a host shadcn app.
- **Calm, operational UI.** Prefer dense, structured views over marketing-heavy
  cards. Use semantic tokens (`bg-background`, `bg-card`, `text-foreground`,
  `text-muted-foreground`, `border-border`, `bg-muted`) and keep accent color
  for meaning: success, warning, destructive, selection, or the primary action.
  Avoid decorative gradients and single-hue palettes.
- **Install confidence.** The first viewport makes the actual widget and install
  command obvious. Registry docs show exact `shadcn add` commands and the files
  they install.
- **Lightweight feedback.** Widgets feel fast and small: no heavy animation,
  layout shift, or multi-step flow unless asked for. States read clearly (idle,
  selected, submitting, done, error recovery), and text input is optional
  context, never a wall in front of the reaction.
- **Accessible and responsive.** Controls have keyboard focus, disabled states,
  and useful labels. Text fits on mobile and desktop. Ratings, controls, charts,
  and panels keep stable dimensions so updates don't shift the layout.

## Working from a reference

A reference (a link, screenshot, or another library's page) is evidence of a
quality the user likes. It is never the spec. Sentimeter's look comes from this
file, so every reference is _translated_ into it:

1. **Start from what exists.** Find the surface's current composition (the
   closest card, list, or panel already on the site) and any approved board.
   The change extends that. Done when you can name the file you are extending.
2. **Name the borrowed quality.** Write down, in the user's words, what they
   like about the reference, such as "the layout and the width of the cards".
   Only that quality transfers. If they have not said, ask before building.
3. **Split structure from signature.** _Structure_ is grid columns, card
   proportions, density, information order, and what is left out. _Signature_
   is the reference's icons and where they sit, its hover and motion effects,
   badges, count styles, copy, colors, and radii. Structure may transfer;
   signature is rendered with Sentimeter's own roles, recipes, and components.
4. **Compare side by side.** Put the result beside the reference and beside the
   existing site. Done when it reads as a sibling of the site and nobody could
   mistake it for the reference. Then say what was borrowed and from where.

The test holds for any reference, however close or far from Sentimeter's
style: the output always looks like Sentimeter.

## Scope and source ownership

| Source                                                               | Owns                                                                                               |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [globals.css](packages/ui/src/styles/globals.css)                    | Shadcn semantic color pairs, light/dark themes, radius, Tailwind mappings, and reduced motion      |
| [foundations.css](packages/ui/src/styles/foundations.css)            | Shared typography, page measures, spacing, surface, elevation, and motion roles                    |
| [Root layout](apps/web/app/layout.tsx)                               | Local Geist Sans/Mono loading and the app-wide theme context                                       |
| [Installed shadcn primitives](packages/ui/src/components)            | Buttons, labels, fields, selects, tabs, tables, overlays, and other interaction foundations        |
| [Design-system reference](apps/web/app/%28site%29/design-system)     | Live foundations, states, and composition examples; shared chapter navigation and specimen framing |
| [Landing compositions](apps/web/components/landing)                  | Marketing applications of the same foundations                                                     |
| [Documentation adapter](apps/web/app/%28site%29/components/docs.css) | Fumadocs semantic mapping and reading/navigation layout                                            |
| [Widget recipes](packages/widgets/src/design-system.ts)              | Scoped widget anatomy, size, and theme recipe                                                      |
| [Widget compound parts](packages/widgets/src/compound/index.ts)      | Shared interaction anatomy used by all widget families                                             |
| [Registry adapter](apps/registry/scripts/registry-adapter.ts)        | Emission of canonical widget source into installable registry items                                |

The website and documentation use these foundations directly. Dashboard layout,
project views, panels, synchronization/error states, hosted-provider messages,
sign-in/sign-up shells, and legal pages also use the shared presentation. Clerk
appearance is mapped to the same theme; authentication, analytics behavior, and
legal copy remain unchanged. Product patterns demonstrate analytics, settings,
validation, empty, and error states without requiring an account. Those pattern
specimens are local examples, not live analytics or account settings. Verify
authenticated flows separately when modifying those routes.

This workflow follows Arlan's
[build-design-system](https://github.com/arla6ka/skills/blob/main/skills/build-design-system/SKILL.md),
[shadcn foundation rules](https://github.com/arla6ka/skills/blob/main/skills/build-design-system/references/base-shadcn.md),
and [token-mapping](https://github.com/arla6ka/skills/blob/main/skills/token-mapping/SKILL.md):
name values by their purpose, compose existing primitives, prove the rules in real
flows, and enforce recurring mistakes with focused checks. No additional skill
installation or replacement primitive library is required.

## Typography and font roles

Geist Sans is the actual default body and display face. Geist Mono is the actual
code face. Both are local variable files loaded at the root, exposed through
`--font-geist-sans` and `--font-geist-mono`, then mapped to `--ds-font-body`,
`--ds-font-code`, and Tailwind's `font-sans`/`font-mono`. The app does not need a
font-service request at build time or in the browser.

Use a role for its intended hierarchy rather than selecting a new size for every
heading. Semantic HTML remains independent: a `ds-title` can be an `h2` in a
small panel, while the page still has one primary `h1`.

| Utility            | Size / line height    | Weight / tracking | Intended use                                           |
| ------------------ | --------------------- | ----------------- | ------------------------------------------------------ |
| `ds-display`       | Fluid 44–72 px / 1.04 | 600 / −0.055em    | One marketing promise, never a dashboard panel heading |
| `ds-page-title`    | Fluid 32–44 px / 1.12 | 600 / −0.04em     | Page subject in docs, reference, and product UI        |
| `ds-section-title` | Fluid 28–36 px / 1.16 | 600 / −0.035em    | A major idea within a page                             |
| `ds-title`         | 20 px / 1.3           | 600 / −0.02em     | Cards, groups, dialogs, and compact sections           |
| `ds-heading`       | 16 px / 1.5           | 600 / −0.01em     | Item titles in lists, cards, and FAQs                  |
| `ds-lead`          | Fluid 18–20 px / 1.65 | 400 / −0.015em    | Page introductions                                     |
| `ds-body`          | 16 px / 1.65          | 400 / −0.01em     | Explanations and documentation                         |
| `ds-body-sm`       | 14 px / 1.6           | 400 / −0.005em    | Descriptions under item titles; notes under specimens  |
| `ds-label`         | 14 px / 1.43          | 500 / −0.005em    | Navigation, form labels, and compact supporting UI     |
| `ds-caption`       | 12 px / 1.5           | 400 / 0           | Metadata only: footers, chrome labels, timestamps      |
| `ds-code`          | 13 px / 1.6           | 400 / −0.02em     | Commands, identifiers, and code                        |
| `ds-eyebrow`       | 11 px / 1.5           | Mono 500 / 0.1em  | Short uppercase editorial labels, used sparingly       |

An item in a list (steps, features, FAQs, anatomy) pairs a `ds-heading` title
with a `ds-body-sm` muted description. Widgets are smaller: their question is
14 px medium in every layout, like `ds-label`, over a 13 px muted
description. Do not set descriptive sentences in `ds-caption`.

Titles balance their lines; body and lead copy use readable wrapping. Use
`ds-reading` to keep paragraphs within `--ds-reading-width` (65ch). Avoid long
all-caps text and do not reduce a field's accessible label to an eyebrow.
Existing shadcn primitives keep their own compact type where appropriate.

## Color and surfaces

Color values belong in `globals.css`; the component API is their semantic role.
The site runs shadcn's **Vega** style on the **Neutral** base (radius
0.625rem) with Sentimeter's violet as `primary` and `ring`, the theme the
approved widget designs were drawn on. Light mode uses a white canvas and cards
with a neutral inset; dark mode uses a near-black canvas and slightly raised
cards. Violet marks primary actions, selection emphasis such as filled stars,
and keyboard focus. `accent` is a neutral interaction surface, so every hover
does not become a colored block. Success is green and always paired with an
icon and words.

| Role pair                                           | Meaning                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `background` / `foreground`                         | Page canvas and primary text                                         |
| `card` / `card-foreground`                          | A contained area at the page surface                                 |
| `popover` / `popover-foreground`                    | Menus, selects, and floating UI                                      |
| `muted` / `muted-foreground`                        | Inset context and secondary text                                     |
| `primary` / `primary-foreground`                    | The main action or selected emphasis                                 |
| `secondary` / `secondary-foreground`                | A quieter action                                                     |
| `accent` / `accent-foreground`                      | Hover and neutral active surfaces                                    |
| `border` / `input`                                  | Structural separators / form-control edges                           |
| `ring`                                              | An independent, visible keyboard-focus indicator                     |
| `destructive`                                       | Destructive actions and errors                                       |
| `brand`                                             | The logo mark; currently an alias of `primary`                       |
| `success` / `success-foreground` / `success-subtle` | Successful outcome, paired solid foreground, and tonal background    |
| `warning` / `warning-foreground` / `warning-subtle` | Attention required, paired solid foreground, and tonal background    |
| `info` / `info-foreground` / `info-subtle`          | Informational context, paired solid foreground, and tonal background |

For a tonal status, use `bg-success-subtle text-success` (or the corresponding
warning/info pair). A solid status uses its `*-foreground`. Pair state color
with words and an appropriate icon; hue alone must never carry the result.
Keep the same semantic classes in both themes and let the theme supply values.

Body and primary pairs exceed 15:1. The stock muted foreground is about 4.7:1 on
white (WCAG AA for body text) and 7:1 in dark mode, so keep long secondary copy
at 14 px or larger. The status pairs were calculated above 6:1. That does not make arbitrary overlays, opacity,
new backgrounds, or every component automatically accessible. Verify the actual
rendered pairing, including focus and hover, whenever changing the theme.

## Space, layout, shape, and depth

Use the 4 px spacing grid. Typical relationships are 4 px between a label and its
support, 8 px within a control group, 12–16 px between related pieces, 24 px
between content groups, and 32 px between larger groups. Space belongs to the
container arranging the content; children should not compete with outer margins.

| Role                  | Contract                                                            |
| --------------------- | ------------------------------------------------------------------- |
| `ds-container`        | Centered content, at most 1200 px, with fluid 20–32 px side gutters |
| `ds-section`          | Fluid 64–112 px vertical spacing for major marketing sections       |
| `ds-reading`          | Maximum 65ch paragraph measure                                      |
| `ds-stack`            | Vertical composition using `--ds-stack-gap`, default 24 px          |
| `--ds-panel-inset`    | Fluid 20–32 px padding for large compositions                       |
| `ds-panel`            | Card surface, hairline edge ring, 12 px radius, soft contact depth  |
| `ds-inset`            | Recessed well: muted/50 surface, 1 px border, 8 px radius           |
| `--ds-edge`           | The hairline edge: foreground at 8 %, drawn as a ring, not a border |
| `--ds-radius-control` | 6 px from the shared 8 px base radius                               |
| `--ds-shadow-panel`   | Edge ring plus low depth for panels and cards                       |
| `--ds-shadow-raised`  | Edge ring plus ambient depth; the feedback widget and floating UI   |

The underlying radius hierarchy remains shadcn's `--radius` and its derived
small/medium/large/extra-large values. Nested layers step down: panel
(`--radius` + 4), well (`--radius`), then the tile or field inside it
(`--radius` − 4). The edge is a ring, so swapping a border for it never shifts
layout. Shadcn `Card` uses the same panel depth. Use meaningful differences between
surfaces instead of making every nested piece another raised card. Shadows have
light and dark values; change the shared role, not a local hardcoded shadow.

Responsive composition should change its structure before compressing controls.
Stack split layouts on small screens, let action rows wrap, and preserve readable
labels. The reference uses a 208 px sidebar on desktop and a labeled chapter
Select on mobile. Documentation can have wider navigation framing while its prose
keeps a reading measure. Tables and code may scroll inside a named region; the
page itself must not overflow. Check 320 px as well as comfortable desktop widths.

## Composition recipes

| Surface       | Composition                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing       | Shared header; one display promise with a real widget; concise supporting copy; clear install action; alternating examples and explanation; shared footer |
| Documentation | Chapter navigation, page title and lead, a bounded live preview, exact commands, then grouped API details; code and tables remain scannable               |
| Analytics     | Page title and operational actions, aligned metric groups, tabular numbers, response table; reserve display scale for marketing                           |
| Settings      | Descriptive group heading, persistent field labels, nearby help/validation, separated action row, explicit save and discard                               |
| Empty state   | Explain why the region is empty and offer one useful next action; preserve the surrounding context                                                        |
| Error state   | Explain the failed operation near its region, retain useful input/context, offer retry, and announce the result accessibly                                |

The [pattern specimens](apps/web/app/%28site%29/design-system/_components/pattern-specimens.tsx)
exercise these relationships with working local state. Their data is explicitly
sample data. Reuse the hierarchy and behavior of a recipe; do not copy a whole
page of utility values into each new screen.

## Components, icons, motion, and accessibility

Use the installed shadcn Button, Input, Textarea, Label, Select, Tabs, Table,
Badge, Switch, and overlays. Install a missing primitive from shadcn rather than
creating another custom implementation. Product-specific page compositions are
built from those primitives and ordinary semantic structure.

Every interactive component needs its applicable default, hover, keyboard-focus,
selected, disabled, pending, success, and error states. Keep selection distinct
from focus. Labels persist after typing; helper text and errors are connected
with `aria-describedby`. Do not use placeholders as the only field name. The one
exception is the widget's optional comment: a visually hidden label names it,
the rating above gives it context, and the placeholder is only a hint. Pending
operations block duplicate submission while preserving context and dimensions.
Status messages use a single suitable live region. Return focus appropriately
after dismissal, and keep navigation reachable with the keyboard.

Lucide is the shared icon family. Use 16 px for inline/dense details, 20 px for
navigation and controls, and 24 px for emphasized feedback. Product specimens
use a 1.75 px stroke.

Controls keep shadcn's stock 36 px (Button, Input, SelectTrigger, TabsList;
`size="sm"` is 32 px and `size="lg"` is 40 px for marketing calls to action). Every interactive control keeps a hit
area of at least 44 px: the primitives extend it invisibly with a pseudo
element, so a smaller drawn size never means a smaller target. Do not override
primitive heights in page code; `site/control-size` rejects it. A text
input cannot draw a pseudo element, so an Input keeps its 36 px field and
always has a persistent visible Label: clicking the label focuses the field,
and together they exceed 44 px. When tabs do not fit their row, put the
TabsList in a wrapper with `overflow-x-auto py-2 -my-2` so it scrolls in one
row without clipping the triggers' hit areas. Links without a
visible box keep `min-h-11` as their target.
Decorative icons have `aria-hidden`; icon-only actions have an accessible name.
The built-in faces are Lucide line icons in both widget layouts.

Motion communicates a state change. Animate only transform, opacity, and
clip-path; never animate layout-driven text. One exception: the survey card
eases its height for 180 ms between steps of different heights, because
transform or clip-path can't move the host's page under the card, and a
shrinking card would otherwise slide over it. Use one strong ease-out through
`--ds-ease`, with `--ds-duration-fast` (120 ms) for control feedback and
`--ds-duration-normal` (180 ms) for a small disclosure. Keep each state's
transform function list identical. Every entrance has a reduced-motion path.
Avoid decorative motion in operational UI. The site has a global reduced-motion
rule; installed widgets must provide their own reduced-motion classes because
host apps do not receive that stylesheet. The motion specimen also has a local
reduction toggle for inspection without changing operating-system settings.

In the widgets one thing moves at a time, on one ease-out
(`cubic-bezier(0.23, 1, 0.32, 1)`): a pressed icon gives to 0.9 (120 ms), a
pick changed with the pointer slides its tint to the new choice (200 ms), and
the note, footer and thank-you fade in (180 ms). Icons come from the host's
library and never change shape; a picked star uses the library's solid star.
Reduced motion keeps only the fades.
<!-- 2026-12-14, Doop board "Step height change: three ways to animate it": the user picked "Animate height" after "let's try to get A to work flawlessly". -->

Use visible focus (`focus-visible:ds-focus` for suitable links/custom composition
boundaries, or the primitive's own focus treatment), semantic heading order,
keyboard-complete navigation, and meaningful live-region messages. A design
system is not accessibility certification; verify the actual rendered flow.

## Widget library contract

The widget has two layouts, the stacked grouped card and the inline bar, and
one theme recipe. Installed widgets read their host application's
shadcn theme; they do not install Sentimeter's site stylesheet, change the
host's global palette, or fetch fonts. For the compound widgets, runtime
recipes in `design-system.ts` remain authoritative. The Feedback primitive is
the exception: it follows its own section below.

### Feedback primitive

`packages/widgets/src/feedback.tsx` is a one-file parts primitive with
`variant="card"` (default) and `variant="inline"`. Its picker is the only part
that changes between widgets: `FeedbackFaces`, `FeedbackStars`,
`FeedbackThumbs` and `FeedbackScale` (0–10) are presets of `FeedbackChoices`,
`FeedbackOptions` lists reasons, and every choice is `{ value, label, tone }`
with any glyph. A value is a number or a stable string id. Stars fill every
choice up to the pick. Every class that differs between card and inline lives in the file's
`layouts` table, and `/spec` checks the two against each other in a browser.
NPS, Survey, and the Feedback Form, Response, Toast and Selection blocks are
built from it too. The sections after this one describe the old compound
widgets that some blocks still use: their `layout` prop, `followUp`,
`--feedback-*` tokens, equal Cancel/Send pair, 6 / 12 / 16 rhythm, and "Try
again" do not apply here.

| Part    | Card                                                                                                                                                                     | Inline                                                                      |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Surface | `bg-card ring-1 ring-foreground/8`, `rounded-xl`, `shadow-sm`, `max-w-84`                                                                                                | Same edge, `rounded-full`, `shadow-sm`; opens into a `rounded-xl` box       |
| Insets  | `px-3 pt-2 pb-3`: text, controls and the footer's buttons all start 12 px from the sides; the title's line height makes the 8 px top read as 13                          | Title `ps-4`, faces `pe-2`, note `px-2`                                     |
| Choices | One `border-input` outline split by `border-border` dividers, 40 px cells with a 44 px hit area, 16 px icons, note attached                                              | 32 px circles with 44 px tall hit areas that meet between them, 16 px icons |
| Scale   | The choices' outline with eleven cells, 44 px tall but only 24 px wide in a 288 px container; "Not likely" / "Very likely" under it, which give way to the attached note | Card only                                                                   |
| Options | The choices' outline split into 44 px rows, a radio dot per row or a checkbox with `multiple`; a pick tints its row like a face                                          | 36 px chips that wrap on their own line, 8 px apart for 44 px targets       |
| Footer  | `bg-muted/60` band, no line above it; ghost Cancel beside `size="sm"` Send                                                                                               | `border-t bg-muted/50` band, same buttons                                   |

It follows the host theme in four ways the table can't show:

- **Shape.** Its radii come from `--radius`. Some shadcn styles (Lyra, Sera)
  square their components in each file and keep `--radius`, so when the host's
  `buttonVariants()` includes `rounded-none`, the widget sets `--radius: 0`
  on its root. Circles stay round, as they do under a host `--radius` of 0.
- **Forced colors.** Windows High Contrast drops box-shadow rings and
  translucent tints, so a choice or option draws a `CanvasText` outline for
  focus, and a pick fills with `Highlight` and `HighlightText`.
- **Fields.** The note sets its own border, padding and focus ring, because
  some host Textareas have no side borders, no padding or no border at all.
- **Contrast.** Muted text uses the host's `muted-foreground`, and Cancel and
  Send keep the host Button's own focus ring. Where a preset's own tokens fall
  under 4.5:1 or 3:1, so do the widget's, as do the host's own components.

Each rule below traces to the user's own words, quoted in its comment.

- **Card and inline render the same parts the same way: the same faces, the
  same title size, weight and color, the same note and footer. They differ
  only in arrangement.** The title is 14 px medium (`text-sm font-medium`)
  in both. `widget/title-type` fails when a `*Title` part sets a different
  text size or weight per layout.
  Why: otherwise the two layouts "feel like different primitives".
  <!-- 2026-12-03, design board: "Look at inline and then look at stacked. Why do they feel like different primitives? The heading text is big. font-weight is higher. The picking face is an emoji, the padding on them is even bigger." 2026-12-03: "if the title is readable here, we should have the inline component be the same as well." 2026-12-11: "I don't understand why the stacked version has a title that has a different font weight compared to the inline one." -->
- **The card takes the inline bar's quiet surface: one `ring-foreground/8`
  edge, a soft shadow, and a tinted footer band with no line above it. The
  only lines inside the card are the faces' outline and its dividers.**
  Why: the card looked "busier" than the inline bar; the user kept "the
  separation between the pickers, the border" and chose the fewer-lines
  variant.
  <!-- 2026-12-08: "Things are just busier. It looks bad." "I'm happy with the stacked style, as in the separation layer, the separation between the pickers, the border. They're cool." Chose prototype "E · Fewer lines": "Yes update it to E." This replaces the 2026-12-03 suggestion of a separator under the picker. -->
- **Everything in the card starts on one edge, 12 px from its sides: title,
  description, faces, note, error and the footer's buttons. Never inset text
  deeper than the controls under it.** The inline bar keeps its title at 16 px
  so the text clears the pill's round end.
  Why: a deeper text inset lined up with nothing (20 px against boxes at 12
  and the note's text at 23), and that near-miss read as a mistake. 12 px is
  the card's existing padding, so aligning changed no size.
  <!-- 2026-12-08, on a screenshot of the card's 16 px side padding: "what about this padding??? compare it with the inline styles!!" 2026-12-13, design board: "what's with the space here? Why isn't every element aligned to the left." "what's the problem with alignment!!!" On a 16 px draft: "Can this not be done with 12 in?" Then: "go with 12px, update the spec rule too". -->
- **Balance the card's top and bottom by the visible letters, not the line
  boxes: the space under the faces (`pb-3`, 12 px) equals the title's visible
  top (8 px padding plus the half-leading of its 20 px line).** Re-measure
  whenever the title's size or line height changes.
  Why: equal padding boxes left the top and bottom looking uneven.
  <!-- 2026-12-08, after the card's padding went to 8 px on every side: "Now the top and bottom padding looks uneven!!" -->
- **The secondary footer action is a ghost button labelled "Cancel", never
  "Skip". It undoes the pick and closes the note without sending, and keeps
  the typed note for the next pick.**
  Why: "Skip" left its meaning unclear: "You're confused here which also
  means the user can get confused." The draft survives "just in case they
  accidentally clicked cancel".
  <!-- 2026-12-03: "Let's change it back to "Cancel" and yes we essentially undo the pick including the input, but for user's sake let's store whatever they enter in the input for that session" 2026-12-08: "move from the skip to the cancel button again. It can be a ghost button" -->
- **Send is `size="sm"` with only a little extra side room (`px-3.5` on the
  card), and keeps one width through Send, sending and Retry. Keep every
  label short (a spinner with a visually hidden "Sending", then "Retry"),
  because the widest label sets the width.**
  Why: a roomy Send was "too much", and the label change must not shift the
  layout.
  <!-- 2026-12-03: "Make sure you account for a layout shift that occurs when "Send" changes to "Sending"(with icon on the left) and "Try again"" 2026-12-08: "a little less room inside the button. Not extremely low like it was in the beginning ... Have some amount of padding, but this is too much." -->
- **The error sits directly under the note, above the footer, and wraps to
  any length. Never put it beside or below the buttons.**
  <!-- 2026-12-03, design board: "Why in the god's name would this error be below??" "Error should be below input box" Then, after it was tried left of the buttons: "No, let's get the error state back to where it belongs. Below the text input." -->
- **A focus ring that spans the faces and the note appears on both halves at
  once. A half drawn on a shadcn `Textarea`, `Input` or `Button` sets
  `transition-none`, because those primitives transition `box-shadow`.**
  `widget/focus-motion` fails a split ring (a focus `[clip-path:inset(…)]`
  plus a focus `ring-*`) that can fade in.
  Why: a half that fades in "looks awkward".
  <!-- 2026-12-08: "Some of the focus style is broken on the input, by the way. It animates in, but it looks awkward." -->
- **A pick shows a light tint of the host's primary with a softer edge, never
  the solid color or a gradient:** `--feedback-tint`, 18% of the primary
  (24% in dark), on the `feedback-pick` layer, its icon in `text-foreground`. `widget/face-pick` fails
  a checked-state solid `*-primary` class inside a `*-face` slot. The scale's
  cells and the options' rows and chips take the same tint. A pointer hover
  stays neutral, so color always means picked. After a thumb is selected,
  hovering the other thumb keeps its icon muted. Both retain their outline.
  <!-- 2026-12-25, on the neutral tint: "Kind of dislike that fact that the slected bg color is always grey regardless of the shadcn style." On the first tint: "the edge i belive what must be muted rather than the bg", then "a little to washy". Chose flat over a gradient after "what if someones shadcn app only used flatt design or a neumorphic design?" This replaces the 2026-12-03 rule below. -->
  <!-- 2026-12-03, design board, on a primary wash over the picked face: "This is stupid. No need to do this." "I mean the highlight btw" "I like the narrow style widget without the purple highlight bullshit." No reason given. -->
- **Focus uses the pick's color, not the host's `ring`:** a crisp
  `--feedback-focus` line on the choices, options, note and form fields, with a
  3 px `--feedback-tint` band around the fields. Many presets have a gray
  `ring`, which clashed with a tinted pick. The line stays at 3:1 or more
  against the surface inside it, the picked tint included.
  <!-- 2026-12-25: "notice how the text input outline uses a different color to the selected glyph. Let's match that and see." Chose "Same colour, clearer line". -->
- **Options carry their own note prompt. With one pick the note asks that
  option's question; with several it asks one shared question ("Anything
  else? (optional)" unless `FeedbackNote` sets its own). The submission's
  `choices` lists every pick in order; `value`, `label` and `tone` describe
  the first.** A hidden native checkbox inside the label that draws its option
  passes `widget/raw-control`, like the faces' radios; a visible one is
  shadcn's Checkbox.
- **The note fades in with opacity only; it never slides down.**
  Why: the slide "looks unnatural and awkward".
  <!-- 2026-12-03: "the text box slides down on picking an option, it looks unnatural and awkward." -->
- **Only the card shows a description; the inline bar never does.**
  Why: "It defeats the purpose of it being compact."
  <!-- 2026-12-03: "Inline component should not need descriptions. It defeats the purpose of it being compact." -->
- **In dark mode the faces and the note sit on `bg-background`, darker than
  the card, not shadcn's default `dark:bg-input/30` field.**
  <!-- 2026-12-03, design board: "I like this dark background. Why isn't this what's being used on the components on the site?" No reason given. -->

### Survey card

`packages/widgets/src/survey.tsx` asks several questions in one card, one
step at a time. It is built on the Feedback primitive: each `SurveyStep` holds
the primitive's own Title, Description, picker and Note, without drawing a card,
footer or thank-you of its own. The survey is card only, with no inline layout,
and the host places it: no fixed position and no close button. It is not the
single-choice reasons survey described further down.

- **Progress is a 2 px line along the card's top edge, clipped by its rounded
  corners: a `bg-foreground/5` track with a `bg-foreground/35` fill that grows
  one step at a time, plus "2 of 4" at the footer's left. No dots.**
- **The footer is the Feedback card's tinted band: the count on the left, then
  Back from the second step on, Skip only on a step marked `optional`, and
  Next. Next stays disabled until the step has an answer, and reads "Finish"
  on the last step.**
- **Everything starts on the card's 12 px edge, as in the Feedback card: each
  step's title, description, picker and note, and the footer's contents.**
- **Answers are saved together at Finish through `onSubmit(answers)`; `onStep`
  reports each answer as the person moves on. Leaving halfway sends nothing.
  Sending and failure look like Send's: a spinner, then the error above the
  footer and Retry.**
- **Steps change with at most an opacity fade, never a slide. Focus moves to
  the new step, so the whole survey can be finished from the keyboard.**
- **`SurveyThanks` takes any children, such as a reward with a code and a
  call to action; without them it shows the primitive's check and thank-you
  line. A reward is a block a host writes, not a survey part.**

<!-- 2026-12-13: decided with the user on the approved v2-survey draft (one survey with steps inside, top progress line, Back/Skip/Next, save at Finish, free-form thanks). No quote recorded. -->

### Composition

Two layouts share every part and state:

- **Stacked** (default) is a card: a question, one outlined response group
  that holds the rating and, after a choice, the comment, then a tinted action
  strip with an equal Cancel and Send pair.
- **Inline** (`layout="inline"`) is a one-line bar: the question beside
  compact choices. A negative choice opens it into a card with the comment and
  the same action strip, with compact buttons on the right; Cancel or a sent
  response collapses it back to a bar. The description is not shown inline.
  Where the bar has no room for one line, the whole row of choices drops under
  the question, never one choice at a time, and the bar takes the open bar's
  corners instead of a pill's. This is the pattern synccn's feedback widget and
  shadcn's responsive Field use.

A pick that asks for no note waits for Send: the inline bar shows a round
check after the choices, the card opens its action strip. Only
`followUp="never"` sends on the pick itself.

The stacked rhythm is 0 / 12 / 8 px: the question and description line boxes
touch and read as one header, which sits 12 px above the picker; every other
part keeps the card's 8 px gap, and the card's inset is 12 px. A card without
a description keeps 8 px under its question, so a description adds space only
where it needs it. The action strip is full bleed, with a hairline above it.
<!-- 2026-12-15, after a 4 px title-to-description gap: "the description should be closer to the heading. just look at shadcn blocks", and "the spacing increased even when there is no description. I don't want that to happen." Earlier, 2026-12-14: "Think of the headline and the description as one component… the spacing between the combined component… with the footer or the input will be a little larger." -->

| Part           | Contract                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| Surface        | One surface, one hairline edge drawn as a ring, a low contact shadow. Host semantic colors by default.        |
| Question       | 14 px medium in the foreground color in both layouts; an optional muted description below it in the card.     |
| Response group | `FeedbackResponse`: one outline, radius `--radius`, holding the rating and the comment, split by hairlines.   |
| Rating         | 36 px outlined segments (32 px circles inline) with 44 px hit areas. A pick gets a 4 % foreground tint.       |
| Stars          | Segments with cumulative fill in the primary color; selection and keyboard focus remain distinct.             |
| Comment        | Opens inside the outline after a choice. Focus rings the whole group 2 px outside it, never with a glow.      |
| Error          | Directly under the comment, above the actions.                                                                |
| Actions        | A tinted strip with a hairline above. Cancel clears an unsent choice; `closeButton` dismisses the widget.     |
| Confirmation   | The card is replaced by a centred green check, a bold line and a muted line; inline shows the check and line. |

The parent owns section gaps. Parts own internal gaps and do not add competing
outer margins. Omit an optional part entirely when it is not needed; do not leave
an empty header or spacer. A new widget family should compose the existing parts
and add behavior only for a new response type.

```tsx
<FeedbackWidget widgetType="emoji" followUp="negative">
  <div data-slot="feedback-header" className="flex flex-col gap-1.5">
    <FeedbackTitle>How was your experience?</FeedbackTitle>
    <FeedbackDescription>Your feedback helps us improve.</FeedbackDescription>
  </div>
  <FeedbackResponse>
    <FeedbackRating variant="emoji" />
    <FeedbackInput placeholder="What went wrong? (optional)" />
  </FeedbackResponse>
  <FeedbackFooter submitLabel="Send" />
</FeedbackWidget>
```

Compositions written before `FeedbackResponse` still render; they simply have no
outline. Segments are 36 px (44 px at `lg`) and NPS rows stay 44 px because two
stacked rows cannot borrow space for a hit area; inline choices are 32 px
circles. Every choice keeps a 44 px tall hit area. Icons are 16 px. Existing
`sm`, `default`, `md`, and `lg` options set the card's maximum width.

### Glyphs

Each rating ships one built-in set, the same in both layouts: Lucide line
faces, Lucide thumbs, and Lucide stars. `glyphs`
(faces, thumbs) and `glyph` (stars) replace the set in both layouts with
anything renderable: an emoji string, an icon element, an `<img>`, or
`{ glyph, label }` for an accessible name. The scale never changes: faces take
five glyphs worst to best (values 1–5), thumbs take two in display order (like
= 1, dislike = 0), and stars take one glyph repeated five times. Custom submit
payload values are therefore unaffected by presentation.
A list of the wrong length falls back to the built-in set and warns.

### Theme

The theme recipe maps its surface, foreground, border, muted text, field,
selection, primary action, focus, and error roles to the host's shadcn
variables, derives the well and edge from them with `color-mix`, and follows
the host radius hierarchy. It does not replace the host's `:root`, `.dark`,
font loading, or global CSS. Keyboard focus and the comment field use the host
`ring`. Success uses the host `--success` when it exists and a green fallback
otherwise, so the confirmation check is always green.

Widgets make no font requests and inherit the host font. `--feedback-font`,
`--feedback-heading-font`, and `--feedback-label-font` can point at the
application's existing font variables. Dark values respond to the host's
Tailwind `dark` variant.

### Usage and overrides

```tsx
import { NpsScore } from "@workspace/widgets";

<NpsScore
  title="How likely are you to recommend us?"
  description="Your feedback helps us improve."
/>;
```

Emoji Feedback, Star Rating, Like / Dislike and NPS are one parts primitive
(`packages/widgets/src/feedback.tsx`, installed at
`components/ui/feedback.tsx`). It does not use the `--feedback-*` tokens:
it styles itself with the host's shadcn tokens, follows the host icon library
through `IconPlaceholder`, and exposes `data-state`, `data-variant` and
`data-note` for overrides. Its look and rules are in
[Feedback primitive](#feedback-primitive).

The workspace import above is for Sentimeter's own app. In an installed project,
use the component path generated by the shadcn registry.

Use `className` for placement and width. Use the typed `style` prop for a
deliberate scoped token override:

```tsx
<NpsScore
  style={{
    "--feedback-heading-font": "var(--font-heading)",
    "--feedback-font": "var(--font-sans)",
    "--feedback-gap": "1rem",
  }}
/>
```

The override belongs to that instance and cascades to its parts. Change paired
roles together: a primary action background needs its primary foreground; a
selected tile needs its selected foreground. Verify contrast after overriding
colors. Do not reach into a widget's DOM with page-specific selectors.

| Variable group                                                                                                                              | Purpose                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `--feedback-surface`, `--feedback-foreground`, `--feedback-muted`, `--feedback-border`, `--feedback-edge`                                   | Card and readable text  |
| `--feedback-shadow`, `--feedback-shadow-raised`, `--feedback-shadow-color`                                                                  | Card and floating depth |
| `--feedback-well`, `--feedback-hover`                                                                                                       | Response well and hover |
| `--feedback-selected`, `--feedback-selected-foreground`, `--feedback-selected-shadow`, `--feedback-star`                                    | Selected rating         |
| `--feedback-input`, `--feedback-input-height`, `--feedback-input-shadow`, `--feedback-field-ring`, `--feedback-field-glow`                  | Comment field           |
| `--feedback-primary`, `--feedback-primary-foreground`, `--feedback-action-shadow`, `--feedback-action-height`                               | Actions                 |
| `--feedback-ring`, `--feedback-success`, `--feedback-error`                                                                                 | Focus and outcome       |
| `--feedback-inset`, `--feedback-gap`, `--feedback-radius`, `--feedback-well-radius`, `--feedback-inner-radius`, `--feedback-control-radius` | Composition and shape   |
| `--feedback-target`, `--feedback-glyph-size`, `--feedback-emoji-size`, `--feedback-icon-size`, `--feedback-icon-stroke`                     | Tile and glyph geometry |
| `--feedback-font`, `--feedback-heading-font`, `--feedback-label-font`, `--feedback-heading-size`, `--feedback-heading-weight`               | Typography roles        |

Keep shared styling in `feedbackStyles`. A recurring visual change belongs in a
named recipe or role there, with examples across the four families, both
layouts, and both themes. `feedbackStyles` is an internal composition helper;
the public package exports `FeedbackStyle` for scoped overrides.

### Parts and inspection hooks

The compound API exposes `FeedbackWidget`, `FeedbackTitle`,
`FeedbackDescription`, `FeedbackResponse`, `FeedbackRating`, `FeedbackInput`,
and `FeedbackFooter`. Place them inside one `FeedbackWidget` so selection,
comment, submission, and disabled state share the same context. The
convenience widgets build this composition for you.

| Slot                                     | Element                                    |
| ---------------------------------------- | ------------------------------------------ |
| `feedback-widget`                        | Widget root                                |
| `feedback-header`                        | Grouped question and description (stacked) |
| `feedback-bar`                           | Question and choices on one row (inline)   |
| `feedback-title`, `feedback-description` | Header content                             |
| `feedback-response`                      | The recessed well (stacked)                |
| `feedback-rating`                        | Named response group                       |
| `feedback-choice`                        | One rating button                          |
| `feedback-glyph`                         | The glyph inside a choice                  |
| `feedback-field`                         | Optional comment label and control         |
| `feedback-footer`                        | Actions and nearby submission feedback     |
| `feedback-status`                        | Successful confirmation                    |

The root also exposes `data-layout` and the public state through
`data-state`. A choice exposes `data-state="selected"` or `"idle"` and
`aria-pressed`. Native and ARIA attributes remain the source for interaction
semantics; data attributes do not replace them.

### State and lifecycle contract

The public state vocabulary remains `idle`, `selected`, `submitting`, and `done`.
An error accompanies a selected response so retry can resubmit the retained
reaction and comment.

| State      | Behavior                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------- |
| Idle       | Response choices are available. Comment and actions appear after a choice.                    |
| Selected   | The selected value is exposed accessibly. Follow-up offers an optional comment and Send.      |
| Reset      | Cancel clears the unsent choice and comment, returns to idle, and focuses the first choice.   |
| Submitting | Keep the response, comment, action footprint and pending feedback; block repeated submission. |
| Failure    | Keep entered data, show the error near the action, and provide "Try again".                   |
| Done       | Close the comment and show persistent confirmation (inline collapses to its bar).             |
| Disabled   | Prevent activation while keeping the context readable.                                        |
| Dismissed  | `closeButton` closes the whole widget and uses the existing focus-restoration behavior.       |

`onReset` fires after Cancel; `onCancel` fires when the close button dismisses
the widget. Once submission starts, the stacked footer retains at least its
measured action height for that mounted widget, so shorter pending, retry, or
confirmation copy cannot collapse it.

Selection must not replace the keyboard-focus ring. Focus is independently
visible around the active control. Icon-only choices need useful accessible
names. Status and errors should announce once, without several competing live
regions reading the same update. Reduced-motion users must retain all state
cues without requiring animation.

Convenience ratings default to `followUp="negative"`. Emoji and stars 1–2,
thumbs down (0), and NPS 0–6 open the optional comment with Cancel and Send.
Other choices open no comment and wait for Send. `followUp="always"` opens the
comment after every choice; `followUp="never"` submits every choice on the
pick. The compound
`FeedbackWidget` keeps manual submission when `followUp` is omitted, so custom
compositions choose their own disclosure policy.

Confirmation stays mounted until the host removes the widget or its close
button dismisses it. Widgets do not start an auto-hide timer. FeedbackForm exposes `onDone` two seconds after confirmation so a host can
close its container; unmounting cancels the callback.

NPS uses one segmented row with eleven values from 0 through 10 and the legend
"Not likely" / "Very likely". Segments divide the available width evenly and
stay 44px tall, including inside a 288px container. It uses the host primary
color for selection and keeps the keyboard-focus ring separate. Arrow keys
move focus within the row; Enter or Space chooses the focused value.

### Free-text feedback

FeedbackForm uses the stacked card recipe with one required text field, a muted
context line, and Send. Empty or whitespace-only text cannot submit. Pending
submission disables the field and Send; failures keep the text for retry. Its
confirmation replaces the field with "Got it. Sorry about that." and "We read
every message." and stays until the host removes it. The field's hidden label
matches its question. The context line wraps at narrow widths.

### Single-choice survey

Survey uses the stacked card with a recessed reason list. Each radio row is at
least 44px tall and may wrap. Arrow keys choose and focus the adjacent reason,
wrapping at the ends; Home and End choose the first and last. One radio is in
the tab order. Selection and keyboard focus remain distinct.

Picking a reason reveals its optional note; changing the reason clears an unsent
note. Skip calls the host's `onSkip` without saving or completing the survey.
Send stays disabled until a reason is selected. Pending locks reasons, note,
and actions. Success keeps the chosen reason visible and shows "Thanks for
telling us." The host can close a container with the same delayed `onDone`
callback as FeedbackForm.

## Governance and verification

Run `bun run check-design`. It exercises deliberately failing and passing
fixtures, then runs both TypeScript-AST source guards. CI already invokes the
same command. A new widget must use the compound parts and canonical recipes;
a new website surface should use the shared foundations and installed primitives.

| Rule                   | Prevents                                              | Use instead                                                         |
| ---------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `site/raw-color`       | Literal palette values in presentation                | Semantic roles from `globals.css`                                   |
| `site/palette-color`   | Tailwind palette shades and black/white choices       | `background`, `foreground`, `primary`, status, or other named roles |
| `site/font-family`     | Untracked literal font overrides                      | Loaded font variables or `font-sans`/`font-mono`                    |
| `site/raw-type`        | Arbitrary type sizes and direct numeric sizes         | `ds-*` roles or semantic type variables                             |
| `site/control-size`    | Height overrides on Button, Input, Select, and Tabs   | The primitive's `size`; it already provides the 44 px hit area      |
| `widget/raw-color`     | Literal color values outside widget recipes           | Host or feedback semantic roles                                     |
| `widget/palette-color` | Independent palette choices in widget parts           | Semantic classes or `feedbackStyles`                                |
| `widget/raw-control`   | Duplicated raw button, textarea, input, and label JSX | Installed shadcn primitives                                         |
| `widget/raw-shape`     | Independent radius/shadow values in parts             | Shared widget recipe variables                                      |
| `widget/title-type`    | A title whose size or weight changes with the layout  | One title size and weight for card and inline                       |
| `widget/focus-motion`  | A split focus ring with a half that fades in          | `transition-none` on every half                                     |
| `widget/face-pick`     | A picked face filled with solid primary               | `has-checked:bg-primary/18 has-checked:text-foreground`             |

The site guard is deliberately scoped to the migrated React sources under
`app/(site)/design-system`, `components/landing`, and `components/docs`.
It inspects presentation attributes, recognized style properties, class helpers,
and named class declarations; explanatory prose and code-example strings are not
presentation. It is a static drift detector, not a data-flow analyzer. It does
not scan global CSS, font loaders, third-party primitives, or automatically
assert that every older route is migrated. Add further source roots deliberately
as their visual contract is reviewed. The widget guard scans
`packages/widgets/src`, excluding its canonical recipe and test fixtures.

The checks permit ordinary layout utilities, structural HTML, semantic variables,
and targeted font specimens. Do not add a rule merely to forbid flexible syntax:
identify a recurring inconsistency, seed its failure, and supply a nearest
correct example. Do not add broad exclusions just to make a failed check pass.

For presentation changes, also run the relevant interaction tests, type checking,
lint, and a production build. Widget changes additionally require
`bun run check-registry` so installed output matches workspace behavior. Browser
verification covers light/dark mode, narrow/desktop widths, real font loading,
long text, keyboard focus, pointer targets, contrast, overflow, and every changed
state. Exercise navigation, form validation, pending, retry, and confirmation;
check reduced motion and verify no visible layout collapse after submission.
Authenticated flows require their own configured validation, beyond the public
sample patterns. A passing guard does not establish visual or accessibility
approval.

When extending the system:

1. Reuse a role or recipe where one already expresses the relationship.
2. If a new role is necessary, change its canonical owner and explain its purpose.
3. Show it in a real composition and all relevant interaction states.
4. Update the live chapter and this contract together.
5. Run the source checks and inspect the rendered result before calling the
   change complete.
