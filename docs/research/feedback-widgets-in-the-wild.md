# Feedback widgets in the wild

Dated 2026-12-12. A survey of open-source feedback widgets and rating controls
outside the shadcn directory listing, read from source. The question it answers:
how do proven implementations behave when the container is narrow (a 288px
popover, a 16rem sidebar, a docs rail), and what can Sentimeter borrow without
inventing anything.

Each GitHub link is pinned to the commit that was read.

## What to borrow

1. **Supabase docs `Feedback`: a container query on the widget itself.** The
   root is `@container`, and the row only goes horizontal once the widget is
   12rem wide: `flex flex-col gap-2 @[12rem]:gap-4 @[12rem]:flex-row @[12rem]:items-center`.
   The same component sits in a page footer and in a narrow sidebar rail
   (`variant="rail"`, which hides the heading with `sr-only` and shrinks the
   buttons to icons with tooltips). This is the closest match to Sentimeter's
   problem: size by the container, not the screen. Apache-2.0.
2. **Cloudflare docs `FeedbackPrompt`: stack everything and render it in both
   placements.** Title on its own line, then the choices, then the reasons as a
   one-per-line radio list, a textarea, and a `w-max` submit button. Nothing is
   side by side, so it needs no breakpoint. The layout renders the same
   component under the article and in the 16rem TOC rail. MIT.
3. **Fumadocs `Feedback`: pick, then the note opens in a Collapsible, then
   thanks replaces the form.** One `onSendAction(feedback)` callback, and
   `{ url, opinion, message }` goes to the host. Its choice row is a plain
   `flex flex-row items-center gap-2` with no wrap, so it shows what to avoid at
   narrow widths. Its floating form does clamp itself:
   `w-[300px] h-32 max-w-[98vw]`. MIT.
4. **Popovers clamp to the space available and fix their width to `w-72`.**
   coss ui's `PopoverPopup` positioner uses `max-w-(--available-width)` (a Base
   UI variable), and the Origin UI and assistant-ui feedback popovers use
   `w-72`, which is 288px. So a feedback widget dropped into a popover gets 288px
   minus padding, about 256px. Design for that width. MIT.
5. **Origin UI rating rows: native radios hidden under a `label`, with
   `flex-1` segments.** The emoji row (`comp-167`) uses fixed `size-9` circles
   in `flex gap-1.5`. The NPS row (`comp-168`, `comp-323`) gives each segment
   `flex-1` inside `flex -space-x-px`, so the row shrinks to whatever width it
   gets. The radio is `sr-only after:absolute after:inset-0`, which makes the
   whole label the hit area. This is the same technique as Sentimeter's native
   radios. MIT.

Also worth knowing:

- **Rating primitives do nothing for narrow widths.** Mantine `Rating` is
  `display: flex; width: max-content`, Chakra and Ark `RatingGroup` are
  `inline-flex`, Kibo `Rating` is `inline-flex items-center gap-0.5`, and ReUI
  `Rating` is `flex items-center`. None of them wraps, shrinks, or uses a
  container query. Five icons of about 20 to 28px simply fit.
- **Accessibility models to copy:** Mantine (native `type="radio"` inputs plus
  labels) and Zag/Ark (`role="radiogroup"` with `role="radio"`,
  `aria-checked`, `aria-posinset`, `aria-setsize`, and a hidden input). Do not
  copy Kibo, whose stars are buttons with no radio role and are all
  `tabIndex={-1}` until a value exists. Do not copy ReUI either: its stars are
  clickable `div`s that cannot take keyboard focus.
- **Not public or not a widget:** Mintlify's "Was this page helpful?" is closed
  source. Nextra's `feedback` is only a link that opens a GitHub issue.
  Docusaurus and Starlight ship no feedback component. The react.dev feedback
  component has been removed from the repo. Vercel and Geist docs feedback is
  not published.

## 1. Supabase docs `Feedback` (container query)

- Live: the "Is this helpful?" block on any page of supabase.com/docs, also in
  the reference sidebar.
- Source: [`apps/docs/components/Feedback/Feedback.tsx`](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/docs/components/Feedback/Feedback.tsx)
  and its modal, [`FeedbackModal.tsx`](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/docs/components/Feedback/FeedbackModal.tsx).
- Licence: Apache-2.0.

**API.** `<Feedback variant?: 'default' | 'rail' className? />`. The data path
is hard-wired: the vote is inserted into a Supabase `feedback` table, and the
comment goes into `feedback_comments`.

**Flow.** It is inline. The title "Is this helpful?" sits over a No (✕) and Yes
(✓) button pair. A click records the vote at once, hides the other button,
slides the picked one into first place, and reveals "Thanks for your feedback!"
together with a "What went well?" or "How can we improve?" button that opens a
modal holding the note form. After the modal is sent, focus returns to that
button. A reducer has two states, `unanswered` and `followup`. Callers pass
`key={pathname}` so the widget resets on every page
([`Reference.sidebar.tsx` L70, L91](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/docs/features/docs/Reference.sidebar.tsx#L70)).

**Narrow widths**
([L162-L169](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/docs/components/Feedback/Feedback.tsx#L162-L169)):

```tsx
<section className={cn('@container', className)} aria-labelledby={titleId}>
  <h2 className={cn('block font-mono text-xs text-foreground-light mb-3', isRail && 'sr-only')}>
  <div className="relative flex flex-col gap-2 @[12rem]:gap-4 @[12rem]:flex-row @[12rem]:items-center">
```

The thank-you text is positioned out of flow only when there is room
([L261-L265](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/docs/components/Feedback/Feedback.tsx#L261-L265)):
`'@[12rem]:absolute', isRail ? '@[12rem]:left-8' : '@[12rem]:left-9'`. Below
12rem the thanks stacks under the buttons. The rail variant hides the heading
visually and turns the buttons into `size-8` icons with tooltips and an
`aria-label`.

**Borrow.** Take the pattern: `@container` on the root and Tailwind v4
`@[width]:` variants that switch the row from stacked to side by side. Sentimeter
could use this pattern for the inline bar: below about 20rem, put the title
above the choices instead of beside them. Tailwind v4 has container queries
built in, so no plugin is needed. Do not copy the visuals or the Supabase data
calls.

## 2. Supabase Studio `FeedbackDropdown` (button plus popover)

- Source: [`FeedbackDropdown.tsx`](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/studio/components/layouts/Navigation/LayoutHeader/FeedbackDropdown/FeedbackDropdown.tsx),
  [`FeedbackWidget.tsx`](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/studio/components/layouts/Navigation/LayoutHeader/FeedbackDropdown/FeedbackWidget.tsx).
  Apache-2.0.

**Flow.** A "Feedback" text button in the header opens a non-modal Radix
`Popover` (`side="bottom" align="end"`). The first stage is a choice between
"Issue" and "Idea". The Idea stage shows a textarea and Send. After sending,
`ThanksMessageView` shows a check icon, "Your feedback has been sent. Thanks!",
and a Close button. Closing the popover resets the stage to `select`.

**Narrow widths.** None. `PopoverContent className="p-0 flex flex-col w-96"`
sets a fixed 384px
([L53-L57](https://github.com/supabase/supabase/blob/6cf74b7e208c3682e80d6fc0046357675a48177d/apps/studio/components/layouts/Navigation/LayoutHeader/FeedbackDropdown/FeedbackDropdown.tsx#L53-L57)).
It is desktop-only.

**Borrow.** Take the flow: trigger, then form, then thanks with Close, and a
reset when the popover closes. Leave the fixed width.

## 3. Cloudflare docs `FeedbackPrompt` (always stacked, two placements)

- Live: "Was this helpful?" on developers.cloudflare.com.
- Source: [`src/components/react/FeedbackPrompt.tsx`](https://github.com/cloudflare/cloudflare-docs/blob/bc813aea25f61510d78263bf2d84b96aa26dc553/src/components/react/FeedbackPrompt.tsx).
  The comment in the file says it was "Ported from the Starlight
  src/components/FeedbackPrompt.tsx". Placement is in
  [`src/layouts/DocsLayout.astro` L280-L310](https://github.com/cloudflare/cloudflare-docs/blob/bc813aea25f61510d78263bf2d84b96aa26dc553/src/layouts/DocsLayout.astro#L280-L310).
- Licence: code is MIT ([`LICENSE-CODE`](https://github.com/cloudflare/cloudflare-docs/blob/bc813aea25f61510d78263bf2d84b96aa26dc553/LICENSE-CODE)),
  content is CC-BY-4.0.

**API.** `<FeedbackPrompt id? />`. The id is unique per placement because two
copies can be in the DOM at once. Data goes to a fixed `fetch` POST of
`FormData` (`option`, `reason`, `info`, `page`, `referrer`), plus an analytics
`track`.

**Flow.** Title, then Yes and No buttons. A pick hides the buttons and changes
the title to "What did you like?" or "What went wrong?". A radio list of
reasons appears, then a two-row textarea, a compact Turnstile, and Submit,
which stays disabled until a reason is picked. After submit, a "Thank you for
your feedback!" pill replaces everything. There is no reset.

**Narrow widths.** It is stacked by construction, so it needs no breakpoint:

- the buttons are `mt-3 flex gap-2`, with only two short `h-8` pills;
- the form is `mt-3 flex flex-col gap-2`, the reasons are `flex flex-col gap-1.5`,
  and each reason is a full-width label;
- the textarea is `w-full`, and Submit is `w-max`.

The layout renders it in the article footer (`mt-10 flex flex-col gap-5`, with
`xl:hidden` when a TOC aside exists) and in the TOC rail
(`pt-6 pr-6 pb-8 pl-8`). The same markup works in both.

**Borrow.** Two pieces. First, the native-radio row inside a label:
`relative flex ... has-[:checked]:border-primary has-[:focus-visible]:border-primary`
with `peer absolute top-0 left-0 h-full w-full cursor-pointer opacity-0` on the
input. Second, the principle that a narrow container gets a vertical layout,
not a squeezed horizontal one.

## 4. Fumadocs `Feedback` and `FeedbackText`

- Docs: fumadocs.dev, "Integrations > Feedback" (installed through the
  Fumadocs CLI). Source:
  [`apps/docs/components/feedback/client.tsx`](https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/apps/docs/components/feedback/client.tsx),
  [`schema.ts`](https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/apps/docs/components/feedback/schema.ts),
  [`feedback.mdx`](<https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/apps/docs/content/docs/(framework)/[framework]/integrations/feedback.mdx>).
- Licence: MIT.

**API.** `<Feedback onSendAction={(f: { url, opinion: 'good' | 'bad', message }) => Promise<{ githubUrl? }>} />`
goes at the end of the page. `<FeedbackText onSendAction>` wraps content and
receives `{ url, blockId, blockBody, message }`. The host supplies one async
callback, and the docs show a server action, a server function, and a `fetch`
to an endpoint. The CLI's codemod inserts the component under `<DocsPage>`
([`packages/cli/src/features/feedback.ts`](https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/packages/cli/src/features/feedback.ts)).

**Flow (page).** The prompt "How is this guide?" sits beside Good and Bad pill
buttons. A pick opens a `Collapsible` holding a required `autoFocus` textarea
(Enter submits, Shift+Enter adds a new line, and IME composition is guarded)
and a Submit button. Submitting runs inside `useTransition`. The result is
saved to `localStorage` under `docs-feedback-${pathname}`, so a reload shows
"Thank you for your feedback!" with "View on GitHub" and "Submit Again".
Collapsing the panel clears the pick.

**Flow (block).** Selecting text inside a `[data-block="feedback"]` block shows
a floating "Feedback" chip, positioned with Floating UI `offset(6), flip(),
shift({ padding: 8 })`. The chip expands into a small form and highlights the
selection with the CSS Custom Highlight API.

**Narrow widths.**

- The page widget has no handling. The row is `flex flex-row items-center gap-2`
  with a `pe-2` prompt and `px-3 py-2` pills, and there is no `flex-wrap`
  ([L98-L99](https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/apps/docs/components/feedback/client.tsx#L98-L99)).
  It works only because it has two short buttons and always sits in the
  article column.
- The block popover is clamped. Its expanded size is
  `'w-[300px] h-32 max-w-[98vw]'`, and its position uses `shift({ padding: 8 })`
  ([L335-L340](https://github.com/fuma-nama/fumadocs/blob/63b357fca64c1e52e563ba2e045d02b23c95cb1a/apps/docs/components/feedback/client.tsx#L335-L340)).

**Borrow.** Three pieces. The callback contract: one async callback that
receives a plain object and returns what the thank-you state needs. The
textarea keydown guard (`e.nativeEvent.isComposing || e.keyCode === 229`). And
`localStorage` keyed by page, which stops repeat votes on reload. Do not borrow
its row layout for narrow hosts.

## 5. coss ui (formerly Origin UI) feedback popovers and rating rows

- Repository: [cosscom/ui](https://github.com/cosscom/ui) (the old
  `origin-space/originui` name redirects here). Docs: coss.com/ui and
  coss.com/origin. Licence: MIT.
- Origin UI (Radix):
  [`comp-388` feedback popover](https://github.com/cosscom/ui/blob/HEAD/apps/origin/registry/default/components/comp-388.tsx),
  [`comp-323` rating dialog](https://github.com/cosscom/ui/blob/HEAD/apps/origin/registry/default/components/comp-323.tsx),
  [`comp-167` emoji radios](https://github.com/cosscom/ui/blob/HEAD/apps/origin/registry/default/components/comp-167.tsx),
  [`comp-168` NPS segments](https://github.com/cosscom/ui/blob/HEAD/apps/origin/registry/default/components/comp-168.tsx),
  [`comp-171` star radios](https://github.com/cosscom/ui/blob/HEAD/apps/origin/registry/default/components/comp-171.tsx).
- coss ui (Base UI):
  [`p-popover-1` feedback popover](https://github.com/cosscom/ui/blob/HEAD/apps/ui/registry/default/particles/p-popover-1.tsx),
  [`ui/popover.tsx`](https://github.com/cosscom/ui/blob/HEAD/apps/ui/registry/default/ui/popover.tsx).

(Read on `main` on 2026-12-12. The commit SHA is not recorded because these
files are copy-paste examples and change often.)

**Function.** These are static examples with no state or submit handling. They
show three patterns:

- an outline "Feedback" button opening a popover with a title, a textarea, and
  "Send feedback" (`comp-388`, `p-popover-1`);
- a dialog holding a 0 to 8 segmented scale, end labels, a "Why did you give
  this rating?" textarea, and a full-width Send (`comp-323`);
- rating rows built from Radix `RadioGroupItem`s hidden inside labels.

**Narrow widths.**

- Popover width is fixed. `comp-388` uses `PopoverContent className="w-72"`
  (288px) and stacks its actions with `flex flex-col sm:flex-row sm:justify-end`.
  That breakpoint follows the viewport, not the popover, so on desktop it lays
  out horizontally inside 288px anyway. `p-popover-1` uses `w-80`.
- coss ui's popover positioner clamps to the viewport:
  `z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)`.
  `--available-width` is Base UI's variable for the space left on the chosen
  side. Radix exposes `--radix-popover-content-available-width` for the same
  job.
- In the emoji row (`comp-167`), each choice is a
  `relative flex size-9 ... rounded-full border` label in `flex gap-1.5`. Five
  of them take a fixed 36px × 5 plus gaps, about 200px, and there is no wrap.
- The segmented scale (`comp-168` and `comp-323`) shrinks to fit. Each label is
  `relative flex size-9 flex-1 ... first:rounded-s-md last:rounded-e-md has-data-[state=checked]:z-10`
  inside `flex gap-0 -space-x-px rounded-md shadow-xs`, so each segment gets
  `flex-1` of the width.
- The radio inside each label is `sr-only after:absolute after:inset-0`, which
  makes the whole label the hit area.

**Borrow.** Two pieces. The `flex-1` segment row, which is the simplest proven
way to make five choices share whatever width the container gives. And the
popover's `max-w-(--available-width)`. Also note that `w-72` (288px) is the
de facto feedback-popover width, which matches Sentimeter's 288px target.

## 6. assistant-ui docs `FeedbackPopover` (reason popover from thumbs down)

- Source: [`apps/docs/components/pages/docs/assistant/feedback-popover.tsx`](https://github.com/assistant-ui/assistant-ui/blob/1c2c9fdbf7146ef3f8f3afaae2166363d0506b57/apps/docs/components/pages/docs/assistant/feedback-popover.tsx),
  used by [`assistant-action-bar.tsx`](https://github.com/assistant-ui/assistant-ui/blob/1c2c9fdbf7146ef3f8f3afaae2166363d0506b57/apps/docs/components/pages/docs/assistant/assistant-action-bar.tsx).
  MIT.

**API.** `<FeedbackPopover open onOpenChange onSubmit={(category, comment?) => void}>{trigger}</FeedbackPopover>`.
The trigger is the child, rendered through Base UI `Popover.Trigger render`.

**Flow.** Thumbs up submits at once. Thumbs down opens the popover
(`modal="trap-focus"`), which holds "What went wrong?", five native radio
reasons, an optional two-row textarea, Cancel (`Popover.Close`), and a
`flex-1` Submit that stays disabled until a reason is picked. Submit calls
`onSubmit`, clears the fields, and closes the popover. Closing it any other way
also clears the fields. The host stores `submittedFeedback` on the message, so
a message cannot be rated twice.

**Narrow widths.** The popup is a fixed
`border-border bg-popover z-50 w-72 rounded-lg border p-4`. Everything inside
stacks (`space-y-3`, `space-y-2`, a `w-full` textarea), and the only row is
Cancel plus a `flex-1` Submit.

**Borrow.** Two pieces. The ask-then-refine split: the positive answer sends
at once and the negative answer opens a short form. And "close means reset".
Both match Sentimeter's pick, then note, then Send flow.

## 7. Mantine `Rating`

- Docs: mantine.dev/core/rating. Source:
  [`Rating.module.css`](https://github.com/mantinedev/mantine/blob/17bb934e0eb1cd2993a3d95da988be33f7586b69/packages/@mantine/core/src/components/Rating/Rating.module.css),
  [`RatingItem.tsx`](https://github.com/mantinedev/mantine/blob/17bb934e0eb1cd2993a3d95da988be33f7586b69/packages/@mantine/core/src/components/Rating/RatingItem/RatingItem.tsx).
  MIT.

**API.** `<Rating value defaultValue onChange count fractions size readOnly emptySymbol fullSymbol getSymbolLabel />`.
It is only a control, with no feedback flow.

**Narrow widths.** It never shrinks. `.root { display: flex; width: max-content; }`,
and symbols are a fixed `--rating-size-*` (14 to 32px).

**Accessibility.** Each item is a native `<input type="radio">`, made
invisible with zero size, `opacity: 0`, and absolute position, next to a
`<label htmlFor>`. Focus shows as `.input:focus-visible + label { outline: 2px solid ... }`.
Fractions use `clip-path: inset(...)`.

**Borrow.** Little that Sentimeter lacks. It confirms the native-radio model.

## 8. Ark UI and Zag `RatingGroup`, Chakra UI `RatingGroup`

- Docs: ark-ui.com, "Rating Group". Machine:
  [`rating-group.connect.ts`](https://github.com/chakra-ui/zag/blob/cb6943c3a85bd9148fadc80b589ae78d33bd8065/packages/machines/rating-group/src/rating-group.connect.ts).
  Chakra styles:
  [`theme/recipes/rating-group.ts`](https://github.com/chakra-ui/chakra-ui/blob/44edc6de216f7076125a8a02c2c8059d5d3ec180/packages/react/src/theme/recipes/rating-group.ts).
  All MIT.

**API.** Parts are `Root`, `Label`, `Control`, `Item`, `ItemIndicator`, and
`HiddenInput`, with `count`, `allowHalf`, `value`, and `onValueChange`.

**Accessibility.** The control has `role: "radiogroup"` and
`aria-orientation: "horizontal"`. Each item has `role: "radio"`,
`aria-roledescription: "rating"`, `aria-checked`, `aria-posinset`, and
`aria-setsize`, plus roving `tabIndex`. A hidden input carries the form value.

**Narrow widths.** None. The Chakra recipe sets `root`, `control`, and `item`
to `display: "inline-flex"`, and each indicator is `width: "1em"; height: "1em"`.

**Borrow.** Only as a reference for the ARIA a non-native rating would need.
Native radios, as Sentimeter uses, get all of this for free.

## 9. Kibo UI `Rating` and ReUI `Rating` (counter-examples)

- Kibo UI: kibo-ui.com/components/rating. Source:
  [`packages/rating/index.tsx`](https://github.com/shadcnblocks/kibo/blob/3d63cdb15b79d972e3dc38a10997987672f9b263/packages/rating/index.tsx).
  MIT. The root is
  `role="radiogroup" aria-label="Rating" className="inline-flex items-center gap-0.5"`,
  and each star is a `<button type="button">` with `p-0.5` and a 20px icon,
  for a hit area of about 24px. It sets no `role="radio"` and no
  `aria-checked`. `tabIndex` is `value === index + 1 ? 0 : -1`, so with no value
  every star is `-1` and the group cannot be reached by Tab.
- ReUI: reui.io, "Rating". Source:
  [`registry-reui/bases/radix/reui/rating.tsx`](https://github.com/keenthemes/reui/blob/34c839ca20c576c99b1eb16739509431f1e5e1aa/registry-reui/bases/radix/reui/rating.tsx).
  MIT. The root is `flex items-center`, sizes come from cva (`gap-2`, `w-4 h-4`
  and up), and stars are `<div onClick>` with no role, focus, or keys. It is
  built for display.

**Borrow.** Nothing. Both are listed so nobody reaches for them because they
are shadcn-styled. Neither handles narrow widths, and both miss accessibility
that Sentimeter already meets.

## 10. Not usable or not public

- **Nextra.** `themeConfig.feedback` renders an "Question? Give us feedback"
  link in the TOC that opens a prefilled GitHub issue (`getGitIssueUrl`), with
  no widget
  ([`toc.tsx`](https://github.com/shuding/nextra/blob/d6e80e1dd627b781429a6ee989b15ebba688c8ea/packages/nextra-theme-docs/src/components/toc.tsx#L55-L61)).
- **Docusaurus and Starlight.** No built-in feedback component. The Starlight
  port lives in Cloudflare's docs (section 3).
- **Mintlify.** "Was this page helpful?" is part of the closed hosted product.
  `mintlify/components` contains no feedback component.
- **react.dev.** The old `Feedback.tsx` is no longer in the repo.
- **Vercel and Geist docs feedback.** The source is not published.

## What this means for the inline bar

No surveyed project squeezes title plus five choices into one line below about
330px. Those that work in narrow places do one of two things:

1. switch to a stacked layout with a container query on the widget's own root
   (Supabase, `@container` and `@[12rem]:flex-row`); or
2. are always stacked (Cloudflare, assistant-ui, coss).

Where a row of equal choices has to fit an unknown width, they give each
choice `flex-1` (Origin UI segments). Popovers that host feedback are
consistently `w-72` (288px) and clamp to the available width. The smallest
borrowed change is therefore a container query on `Feedback` that puts the
inline title on its own line below a threshold, with the choices sharing the
row through `flex-1`.
