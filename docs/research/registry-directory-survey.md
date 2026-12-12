# Registry directory survey: feedback, rating, and narrow choice rows

Survey date: 2026-12-12. Source: the shadcn registry index at
<https://ui.shadcn.com/r/registries.json> (653 registries). For each one we
fetched `<registry>/r/registry.json` (576 parsed), searched item names for
feedback, rating, NPS, thumbs, survey, helpful, face, segmented, and
toggle-group, then read the embedded source of about 70 candidates. Every
class string below is quoted from source, not from demos or marketing pages.

The question: Sentimeter's inline bar (title plus five choices on one line)
needs about 330px and gets cramped in a 288px popover or a 16rem sidebar. What
do other registries do about width?

## What to borrow

Almost nobody solves this. Of about 70 feedback and rating components, only
two use a container query, and one of those declares `@container` without
ever using it. Most use viewport `sm:` breakpoints, which do nothing inside a
popover on a desktop screen. The patterns worth taking:

1. **Official shadcn Field, `orientation="responsive"`.** This is the
   canonical shadcn way to put a row inside a container and stack it when
   narrow: `@container/field-group` on the parent, then
   `flex-col … @md/field-group:flex-row`. Sentimeter can name its own
   container (`@container/feedback`) and switch the inline bar between row and
   stack with one container variant. Hosts already know this pattern from
   shadcn.
2. **Kino rating: the choices share the width.** The row is
   `w-[calc(var(--rating-max)*var(--rating-cell))] max-w-full`, each cell is
   `min-w-0 flex-1`, and each glyph is `w-[min(var(--rating-star),100%)]`.
   In a wide container the row keeps its natural size. In a narrow one the
   cells shrink evenly and never overflow.
3. **synccn feedback-widget: wrap the title above the choices.** It is the
   closest match to our component (question, faces or thumbs, a note after a
   pick, Cancel/Send, a thank-you), and its whole narrow strategy is one line:
   `flex flex-wrap items-center justify-between gap-2`. When the question and
   faces stop fitting on one line, the faces drop to a second line.
4. **shadcnblocks nps-scale: equal fluid columns.** It uses
   `gridTemplateColumns: repeat(n, minmax(0, 1fr))` with `aspect-square
min-w-0` cells, so 11 scores fit any width. The `sm:` swap to fixed height
   is a viewport query; replace it with a container query.
5. **hairline button-group / glint-ui flood-pills: change how the row looks,
   not its size.** Hairline uses a ResizeObserver to fold labels into icons
   when the row overflows its parent. Glint uses pure CSS (`@container` with
   `@xl:flex` / `@xl:hidden`) to swap the row for a compact menu. Pure CSS is
   the simpler option for us: hide the visible title or labels below a
   container width and keep them as accessible names.

Smaller points worth copying: shadcn Questionnaire's
`grid-cols-[minmax(0,1fr)_auto_auto]` action row; miseui's `pointer-coarse:h-10`
for touch targets; Notra's note that its form "has no surface of its own, so
drop it into a popover, dialog or card".

Patterns to avoid: viewport breakpoints for container problems (`sm:` in
shadcnblocks, 7ovr, kokonutui); viewport units for input width
(`w-[min(14rem,48vw)]` in xevrion); a JS `width` prop (uibrik); and hard-coded
grid counts with no shrink rule (`grid-cols-11` in reactframe).

## Findings

### 1. shadcn (official): Field `orientation="responsive"`

- Docs: <https://ui.shadcn.com/docs/components/base/field>
- Source: <https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/base/ui/field.tsx>
  (registry JSON: <https://ui.shadcn.com/r/styles/base-nova/field.json>)
- License: MIT
- API: `FieldGroup`, `Field orientation="vertical" | "horizontal" | "responsive"`,
  `FieldLabel`, `FieldContent`, `FieldDescription`, and other parts.
- Function: form layout primitive, not a feedback widget. Third-party
  registries already build radio rows on it, e.g. designali `radio-group-50`
  ("Settings row using responsive field orientation so the radio group wraps
  below on narrow widths").
- Narrow behaviour (container query):

  ```ts
  // FieldGroup
  "group/field-group @container/field-group flex w-full flex-col gap-5 …";
  // Field, orientation: responsive
  "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto …";
  ```

  The parent is a named container. The child stacks by default and becomes a
  row at `@md` (28rem) of that container. The default is the stacked layout,
  and the row is the enhancement.

- Borrow: the pattern, as is. Put `@container/feedback` on a wrapper (the
  element that is the container cannot query itself), stack by default, and
  use a row at a Tailwind v4 container size near 330px (`@xs` = 20rem = 320px,
  or an arbitrary `@[21rem]/feedback`). The shadcn Card header already uses
  `@container/card-header` the same way.

### 2. shadcn (official): Questionnaire

- Docs: <https://ui.shadcn.com/docs/components/base/questionnaire>
- Source: <https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/base/ui/questionnaire.tsx>
- License: MIT
- API: `Questionnaire` (items, onSubmit, `shortcuts="numbers"`),
  `QuestionnaireItem`, `QuestionnaireTitle`, `QuestionnaireDescription`,
  `QuestionnaireChoices`, `QuestionnaireChoice`, `QuestionnaireInput`,
  `QuestionnaireError`, `QuestionnaireProgress`, `QuestionnaireActions`,
  `QuestionnairePrevious`, `QuestionnaireSkip`, `QuestionnaireNext`,
  `QuestionnaireSubmit`. The behaviour comes from `@shadcn/react/questionnaire`.
- Function: a multi-step survey inside a form. Hosts show their own completion
  state; 7ovr's blocks swap in an `Empty` "Thanks" panel and move focus to it.
- Narrow behaviour:
  - Choices stack: `"group/questionnaire-choices grid min-w-0 gap-2"`.
  - Each choice is a full-width row with a native input laid over it:
    `"… relative flex min-h-11 … items-start …"` and the input is
    `"absolute inset-0 z-10 size-full cursor-pointer opacity-0"`.
  - Actions: `"grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:min-h-8"`.
    Touch-size targets by default, shrinking at the `sm` viewport.
- Borrow: the `minmax(0,1fr)_auto_auto` action grid for Cancel/Send, and
  `min-w-0` on every flex or grid child. Sentimeter already overlays native
  radios, so that part needs no change.

### 3. 7ovr survey blocks (built on Questionnaire)

- Docs: <https://7ovr.com/blocks/survey>
- Source: <https://7ovr.com/r/survey-4.json> ("Was this page helpful?"),
  <https://7ovr.com/r/survey-2.json> (NPS)
- License: free blocks are MIT-0 (<https://7ovr.com/license>).
- Function: survey-4 is a page-feedback card with three worded choices
  ("Not Useful / Useful / Very Useful"), an optional "What could be better?"
  step, a Send button, and a thank-you `Empty` that receives focus. survey-2
  is a 0–10 NPS.
- Narrow behaviour: survey-4 stacks its choices vertically in a
  `Card className="w-full max-w-sm"`, so width never becomes a problem.
  survey-2 squeezes 11 columns:
  `<QuestionnaireChoices className="grid-cols-11 gap-1 sm:gap-1.5">`, with
  the radio dot hidden via `[&_[data-slot=questionnaire-choice-indicator]]:hidden`.
- Borrow: the idea that a card variant can simply stack worded choices.
  `grid-cols-11` with `gap-1` is the minimal NPS row.

### 4. synccn: feedback-widget (closest twin)

- Docs: <https://synccn.com/components/feedback-widget>
- Source: <https://github.com/synccn-ui/synccn/blob/main/src/registry/ui/feedback-widget.tsx>
- License: MIT
- API: `FeedbackWidget({ question?, onSubmit, variant?: "emoji" | "thumbs", className? })`.
  It is a single component, not compound. `onSubmit({ rating, comment })` may
  return a promise.
- Function: inline "Was this page helpful?" card. Picking a face opens a
  textarea whose placeholder depends on the rating, plus Cancel and "Send
  feedback". It shows "Sending…" while the promise runs, then a
  `role="status"` thank-you. On a rejected promise it quietly returns to idle,
  with no error message.
- Narrow behaviour:

  ```tsx
  <div className="flex flex-wrap items-center justify-between gap-2">
    <p className="pl-1 text-sm font-medium">{question}</p>
    <div role="radiogroup" className="flex gap-1">
      …size-9 buttons…
    </div>
  </div>
  ```

  That is its only width handling. Below about 310px the faces wrap under the
  question.

- Borrow: confirmation that "wrap the choices under the title" is the
  accepted way to go narrow. Sentimeter's inline root already uses
  `flex-wrap`. The difference is what wraps: synccn wraps the choice group as
  one block, never individual faces. Its 36px targets are smaller than our
  44px rule.

### 5. Kino UI: Rating (stars share the width)

- Docs: <https://kinoui.com/docs/components/rating> (the narrow example is
  `rating-4`: "In a narrow column the stars share its width.")
- Source: <https://github.com/LGLabGreg/kino/blob/main/registry/components/kino/rating.tsx>
- License: MIT
- API: `Rating({ max, defaultValue, value, onValueChange, size, … })` on
  Kino's `choice` primitive (radio semantics, arrow keys).
- Narrow behaviour (pure CSS, no media or container queries):

  ```ts
  // root
  'group/rating relative inline-flex w-[calc(var(--rating-max)*var(--rating-cell))] max-w-full'
  // sizes
  default: '[--rating-cell:var(--control-height-xs)] [--rating-star:1.25rem]'
  // cell
  'relative flex h-(--rating-cell) min-w-0 flex-1 items-center justify-center'
  // glyph
  '… [&_svg]:h-(--rating-star) [&_svg]:w-[min(var(--rating-star),100%)]'
  ```

  `--rating-max` is set inline from `max`. The row wants N × cell width but is
  capped at `max-w-full`. Cells are `flex-1 min-w-0`, so they shrink evenly,
  and the glyph shrinks with its cell.

- Borrow: this is the cleanest drop-in for a choice row that has to fit any
  container. With five 44px targets, the row only shrinks below 220px plus
  gaps. In a 288px popover nothing shrinks; it just stops overflowing.

### 6. shadcnblocks: nps-scale, face-rating, survey1

- Source: <https://shadcnblocks.com/r/nps-scale.json>,
  <https://shadcnblocks.com/r/face-rating.json>,
  <https://shadcnblocks.com/r/survey1.json> (all fetched without auth; the
  docs pages returned HTTP 429 to our fetch).
- License: not confirmed. The license page renders client-side. Check
  <https://www.shadcnblocks.com/license> before copying code; borrowing the
  layout idea is safe.
- API: `NpsScale({ value, defaultValue, onValueChange, min, max, label, lowLabel, highLabel, colored, itemClassName })`;
  `FaceRating({ options: {value,label,mood,color,emoji,caption}[], value, onValueChange, label, hideLabels, dimUnselected, faceClassName })`.
  Both use button radios with roving tabindex and arrow keys.
- Narrow behaviour:

  ```tsx
  // nps-scale
  className="grid gap-1 sm:gap-1.5"
  style={{ gridTemplateColumns: `repeat(${scores.length}, minmax(0, 1fr))` }}
  // each score
  "flex aspect-square min-w-0 items-center justify-center … sm:aspect-auto sm:h-10"
  // face-rating group / item / face
  "flex items-start gap-2 sm:gap-4"
  "group flex flex-1 flex-col items-center gap-2 …"
  "flex aspect-square w-full max-w-16 items-center justify-center rounded-full …"
  ```

  Both scale fluidly with `minmax(0,1fr)` or `flex-1`, and an `aspect-square`
  face capped by `max-w-16`. A `hideLabels` prop keeps labels for screen
  readers only. The `sm:` switches are viewport queries.

- Borrow: `repeat(n, minmax(0,1fr))` plus `min-w-0` for the choices, and the
  `hideLabels`-style option. Replace `sm:` with a container variant. The
  `itemClassName` doc comment says it directly: "e.g. `aspect-auto h-9` for
  short scales on narrow screens".

### 7. Hairline UI: button-group (labels fold into icons)

- Docs: <https://hairlineui.com/ui/button-group>
- Source: <https://hairlineui.com/r/button-group.json>
- License: component library is MIT (<https://hairlineui.com/license>, §6).
- API: `ButtonGroup({ items: {id,label,icon,iconOnly,active,onClick,…}[], variant, size, orientation, collapseLabels = true, label })`.
- Narrow behaviour (ResizeObserver on the parent, with hysteresis):

  ```ts
  // Labels fold into icons when the row stops fitting its parent (with some hysteresis).
  const available = parent ? parent.clientWidth : window.innerWidth;
  if (!was && full > available - 8) return true;
  if (was && full + 24 <= available) return false;
  ```

  Root: `relative isolate inline-flex max-w-full shrink-0 …`.

- Borrow: the idea that a row changes its representation, not its size, when
  it doesn't fit, and that hysteresis stops it flickering at the threshold.
  Use CSS (finding 8) unless the threshold has to come from measured content.

### 8. glint-ui: flood-pills (CSS container swap)

- Source: <https://github.com/gabbygab18/glint-ui/blob/main/src/registry/items/flood-pills/flood-pills.tsx>
  (registry: <https://glint-ui-seven.vercel.app/r/flood-pills.json>)
- License: MIT according to its site (GitHub reports NOASSERTION).
- Function: pill navigation; "a compact menu on narrow containers".
- Narrow behaviour:

  ```tsx
  <div className={cn("@container relative w-full max-w-3xl", className)}>
    <ul className="hidden items-center gap-1 @xl:flex">…pills…</ul>
    <button className="… size-11 … @xl:hidden">…menu trigger…</button>
  ```

- Borrow: unnamed `@container` plus `hidden … @<size>:flex` is the smallest
  pure-CSS way to swap layouts. For Sentimeter, the equivalent is hiding the
  inline title below a container width, or moving it above the choices.

### 9. uibrik: nps-strip

- Docs: <https://uibrik.com/components/nps-strip>
- Source: <https://github.com/Malay146/uibrik/blob/main/components/nps-strip/nps-strip.tsx>
- License: MIT
- API: `NpsStrip({ value, defaultValue, onChange, prompt, lowLabel, highLabel, segmentLabels, followUps, placeholder, submitLabel, thanksLabel, onSubmit, colors, width = 460, className })`.
- Function: 0–10 in a pill track. Picking a score expands a band-specific
  follow-up question, a textarea, and a full-width submit, then a thank-you.
- Narrow behaviour: cells are
  `"relative flex h-9 min-w-0 flex-1 … tabular-nums …"`, so 11 cells shrink
  evenly. The root caps itself with a JS prop: `style={{ maxWidth: width }}`.
  The follow-up line uses `truncate`.
- Borrow: `flex-1 min-w-0` cells only. Skip the `width` prop; width belongs to
  the container.

### 10. Notra: feedback (message-first, faces as a small toolbar)

- Docs: <https://ui.usenotra.com/components/feedback>
- Source: <https://ui.usenotra.com/r/feedback.json> (six files; we found no
  public GitHub repo, and `usenotra/notra` returns 404).
- License: unknown.
- API: `FeedbackForm({ onSubmit({ message, sentiment }), onError, labels, maxLength, autoFocus, className })`.
- Function: the textarea comes first and Send requires a message. Four
  optional faces sit in a Base UI `ToggleGroup` beside the Send button, which
  shows ⌘↵ or Ctrl ↵. On error the draft is kept. The doc comment says it
  "has no surface of its own, so drop it into a popover, dialog or card".
- Narrow behaviour: none needed. Faces are `size-7` icons in
  `"relative flex w-fit items-center gap-0.5 p-0.5"` next to an `sm` button in
  `"flex items-center justify-between gap-2 p-1.5"`, so the whole toolbar is
  about 250px.
- Borrow: the "no surface of its own" stance for popover hosts. The small
  faces conflict with our 44px target rule, so take the stance, not the sizes.

### 11. kokonutui: helpful-rating

- Docs: <https://kokonutui.com/docs/feedback/helpful-rating>
- Source: <https://github.com/kokonut-labs/kokonutui/blob/main/components/kokonutui/helpful-rating.tsx>
- License: MIT
- API: `HelpfulRating({ question?, onSubmit?({ rating, reasons, note }), className? })`.
- Function: one large animated face reacts to the answer. Five levels appear
  in `"mt-4 grid grid-cols-5 gap-1.5"`, then reason chips in
  `"mt-2 flex min-h-[72px] flex-wrap content-start gap-1.5"`, a note, a
  full-width submit, and a thank-you.
- Narrow behaviour: equal grid columns and wrapping chips. The textarea uses
  `text-[16px] … sm:text-[14px]` so iOS doesn't zoom on focus (viewport).
- Borrow: `flex-wrap` for any secondary chips. `text-base` on the note at
  small sizes is a cheap fix for iOS zoom.

## Other items read, briefly

| Registry / item                                                                                                                                                                                    | Narrow technique found in source                                                                                  | Verdict                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| miseui `rating` ([registry JSON](https://miseui.junsu4621.workers.dev/r/rating.json))                                                                                                              | Number row `grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1`; cells `h-7 min-w-0 … pointer-coarse:h-10`      | Borrow `pointer-coarse:` for touch height instead of a viewport breakpoint |
| uiloft `score-band-survey-form` ([docs](https://uiloft.dev/components/score-band-survey-form))                                                                                                     | `flex h-12 gap-1` row, cells `grid min-w-0 place-items-center`                                                    | Same as uibrik; nothing new                                                |
| creance `feedback` ([CSS](https://github.com/amitshrivastavaa/creance/blob/main/packages/react/src/molecules/Feedback/Feedback.css), MIT)                                                          | `.cr-feedback__row { display:flex; flex-wrap:wrap; … }`                                                           | Thumbs then an optional comment; same wrap as synccn                       |
| stealth `thumbs-feedback` ([registry JSON](https://www.stealth.pm/r/thumbs-feedback.json))                                                                                                         | `flex w-fit max-w-full …`, error text `min-w-0 truncate`; ResizeObserver animates height only                     | Nothing for width                                                          |
| xevrion `helpful-prompt` ([source](https://github.com/xevrion/ui-lab/blob/main/src/lab/components/helpful-prompt.tsx), MIT)                                                                        | Note input `w-[min(14rem,48vw)]`                                                                                  | Avoid: viewport unit inside a component                                    |
| reactframe `feedback-rating-card` ([registry JSON](https://reactframe.com/r/feedback-rating-card.json), MIT)                                                                                       | Root `@container …`, but no `@` variants anywhere; scale is `grid-cols-11` / `grid-cols-5`; `min-h-[560px]`       | Avoid: a demo stage, not a component                                       |
| hextaui `ui-sdk-segmented-control` ([registry JSON](https://hextaui.com/r/ui-sdk-segmented-control.json))                                                                                          | Root `inline-flex w-fit max-w-full min-w-0`; items `min-w-0 flex-1 … whitespace-nowrap`                           | Same idea as Kino, less complete                                           |
| coss `segmented-control`                                                                                                                                                                           | ResizeObserver positions the indicator only                                                                       | Nothing for width                                                          |
| kind-ui `feedback`, prompt-kit `feedback-bar`, nexus-ui `feedback-bar`, assistant-ui `elements-feedback-dialog`, quill `ai-feedback`, craftui `feedback-switch`                                    | Thumbs for AI messages; reasons in `flex flex-wrap gap-1.5`                                                       | Different domain (per AI message); only the chip wrap                      |
| bash, beui, karaui, mischief, indiacn, lema-ds, uiloft `fold-back-feedback-widget`, nexus-labs `feedback-pill`, formetry `morphing-feedback`, hyperblur `form-feedback`, ericts `feedback-popover` | Floating corner launcher; fixed panel sizes; `sm:` viewport tweaks                                                | Different placement (launcher); nothing for containers                     |
| kibo-ui, diceui, reui, caliper, corsair-ui, minidev, ark-cn ratings                                                                                                                                | `inline-flex items-center gap-*` star rows; caliper wraps its value label with `flex flex-wrap … gap-x-3 gap-y-1` | No shrink rule; fine at five small stars                                   |
| spectrumui `face-rating`, devl `star-and-emoji-rating`, reactframe `emoji-rating-scale`, uiable `slider-emoji-rating`                                                                              | Fixed-size faces; uiable header `flex flex-wrap items-center justify-between gap-2`                               | Nothing new                                                                |

## Registries with nothing relevant

None of these has a feedback, rating, NPS, or face item; searching them again
won't help:
magicui, aceternity (backgrounds only), animate-ui (thumbs icons only),
motion-primitives, eldoraui, ai-elements, blocks-so, billingsdk, supabase,
8bitcn, retroui, tailark (toggle-group only, plus an illustration called
"agent-feedback"), smoothui (emoji reaction bar only), intentui (toggle group
only). Icon registries (keyline, iconaut, hugeicons-animated, coolicons,
doodle-icons, animateicons) only ship thumbs-up/down glyphs. agentcn's
`feedback-summary` items are AI agents, not UI.

The registrydirectory and shadcnblocks indexes mirror other registries'
items; their relevant entries are covered above. The originui, shadcn-io,
shadcnstudio, plate, and kokonutui indexes did not answer at
`/r/registry.json` (kokonutui was read through GitHub instead).
