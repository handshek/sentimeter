import type { CSSProperties } from "react";

/** Scoped overrides. Fonts are supplied by the host; widgets never fetch assets. */
export type FeedbackStyle = CSSProperties & {
  [token: `--feedback-${string}`]: string | number | undefined;
};

// Both layouts sit on the page with one hairline edge and a low contact shadow.
const surfaceShadow =
  "0 0 0 1px var(--feedback-edge), 0 2px 2px var(--feedback-shadow-color)";
// Floating surfaces (toast, selection toolbar) need ambient depth to lift off content.
const raisedShadow =
  "0 0 0 1px var(--feedback-edge), 0 1px 2px var(--feedback-shadow-color), 0 8px 24px var(--feedback-shadow-color)";

// The widget reads the host's shadcn theme. Colors map to its semantic
// variables and corners follow its radius. Spacing is fixed.
export const feedbackTheme = {
  className:
    "[--feedback-surface:var(--card)] [--feedback-foreground:var(--card-foreground)] [--feedback-muted:var(--muted-foreground)] [--feedback-border:var(--border)] [--feedback-edge:color-mix(in_oklab,var(--foreground)_8%,transparent)] [--feedback-shadow-color:oklch(0_0_0/5%)] [--feedback-well:color-mix(in_oklab,var(--muted)_50%,var(--card))] [--feedback-input:var(--card)] [--feedback-hover:color-mix(in_oklab,var(--foreground)_4%,transparent)] [--feedback-selected:color-mix(in_oklab,var(--accent),var(--foreground)_6%)] [--feedback-selected-foreground:var(--foreground)] [--feedback-pick:var(--feedback-hover)] [--feedback-star:var(--primary)] [--feedback-primary:var(--primary)] [--feedback-primary-foreground:var(--primary-foreground)] [--feedback-ring:var(--ring)] [--feedback-field-ring:var(--ring)] [--feedback-field-glow:color-mix(in_oklab,var(--ring)_25%,transparent)] [--feedback-success:var(--success,oklch(0.55_0.14_155))] [--feedback-error:var(--destructive)] dark:[--feedback-shadow-color:oklch(0_0_0/40%)] dark:[--feedback-input:color-mix(in_oklab,var(--background)_50%,var(--card))] dark:[--feedback-success:var(--success,oklch(0.77_0.13_155))]",
  style: {
    "--feedback-inset": "1rem",
    "--feedback-gap": "0.75rem",
    "--feedback-radius": "calc(var(--radius, 0.5rem) + 4px)",
    "--feedback-well-radius": "var(--radius, 0.5rem)",
    "--feedback-inner-radius": "max(0px, calc(var(--radius, 0.5rem) - 4px))",
    "--feedback-control-radius": "max(0px, calc(var(--radius, 0.5rem) - 2px))",
    "--feedback-input-height": "5.5rem",
    "--feedback-target": "2.25rem",
    "--feedback-action-height": "2.25rem",
    "--feedback-glyph-size": "1.25rem",
    "--feedback-emoji-size": "1.125rem",
    "--feedback-icon-size": "1rem",
    "--feedback-icon-stroke": "1.75",
    "--feedback-heading-size": "0.875rem",
    "--feedback-heading-weight": "500",
    "--feedback-font": "inherit",
    "--feedback-heading-font": "inherit",
    "--feedback-label-font": "inherit",
    "--feedback-shadow": surfaceShadow,
    "--feedback-shadow-raised": raisedShadow,
    "--feedback-input-shadow": "none",
    "--feedback-action-shadow": "0 1px 2px var(--feedback-shadow-color)",
    "--feedback-selected-shadow": "none",
  } satisfies FeedbackStyle,
};

export const feedbackSizes = {
  sm: { "--feedback-max-width": "20rem" },
  default: { "--feedback-max-width": "23rem" },
  md: { "--feedback-max-width": "25rem" },
  lg: {
    "--feedback-max-width": "27.5rem",
    "--feedback-target": "2.75rem",
    "--feedback-glyph-size": "1.5rem",
    "--feedback-emoji-size": "1.25rem",
    "--feedback-icon-size": "1.25rem",
  },
} as const;

// The inline bar uses compact 32 px choices and actions; each keeps a 44 px
// tall hit area.
export const feedbackLayouts = {
  stacked: {},
  inline: {
    "--feedback-max-width": "22rem",
    "--feedback-target": "2rem",
    "--feedback-action-height": "2rem",
  },
} as const satisfies Record<string, FeedbackStyle>;

// The parent owns section spacing. Parts own only their internal spacing.
export const feedbackStyles = {
  root: "group/feedback relative w-full max-w-[var(--feedback-max-width)] rounded-[var(--feedback-radius)] bg-[var(--feedback-surface)] font-[family-name:var(--feedback-font)] text-sm leading-5 text-[var(--feedback-foreground)] shadow-(--feedback-shadow)",
  // Only the card queries its own width. The inline bar sizes to its content
  // until its footer opens.
  rootStacked: "@container/feedback",
  rootInline:
    "w-fit rounded-[calc(var(--feedback-radius)*2)] has-[[data-slot=feedback-confirm]]:max-w-[calc(var(--feedback-max-width)+2.5rem)] has-[[data-slot=feedback-footer]]:w-full has-[[data-slot=feedback-footer]]:rounded-[var(--feedback-radius)]",
  contentInline: "flex min-w-0 flex-col",
  // A finished card shows only its thank-you, centred at the idle height.
  content:
    "flex min-w-0 flex-col gap-[var(--feedback-gap)] p-[var(--feedback-inset)] group-data-[state=done]/feedback:justify-center group-data-[state=done]/feedback:py-3 group-data-[state=done]/feedback:[&>[data-slot=feedback-header]]:hidden group-data-[state=done]/feedback:[&>[data-slot=feedback-title]]:hidden group-data-[state=done]/feedback:[&>[data-slot=feedback-description]]:hidden group-data-[state=done]/feedback:[&>[data-slot=feedback-response]]:hidden",
  header: "flex min-w-0 flex-col gap-1.5",
  title:
    "font-[family-name:var(--feedback-heading-font)] text-[length:var(--feedback-heading-size)] leading-5 font-[number:var(--feedback-heading-weight)] text-[var(--feedback-foreground)] [overflow-wrap:anywhere]",
  // The bar's question keeps one line beside the choices when it fits.
  titleInline: "min-w-0",
  description:
    "text-sm leading-5 text-[var(--feedback-muted)] [overflow-wrap:anywhere]",
  bar: "flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 ps-4 pe-2 group-data-[state=done]/feedback:hidden",
  focus:
    "focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--feedback-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--feedback-surface)]",
  // One outline holds the rating, its note, and any context. Typing in the
  // note rings the whole group so the note never looks cut out of it. A rating
  // is not clipped, so its choices can reach a 44 px hit area past the
  // outline; its outer corners are rounded by responseCorners instead.
  response:
    "flex min-w-0 flex-col [&:not(:has(>[data-slot=feedback-rating]))]:overflow-hidden rounded-[var(--feedback-well-radius)] border border-[var(--feedback-border)] bg-[var(--feedback-input)] has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-[var(--feedback-ring)] has-[textarea:focus-visible]:ring-offset-2 has-[textarea:focus-visible]:ring-offset-[var(--feedback-surface)]",
  responseCorners:
    "[--feedback-corner:calc(var(--feedback-well-radius)-1px)] [&>[data-slot=feedback-rating]:first-child>[data-slot=feedback-choice]:first-child]:rounded-ss-(--feedback-corner) [&>[data-slot=feedback-rating]:first-child>[data-slot=feedback-choice]:last-child]:rounded-se-(--feedback-corner) [&>[data-slot=feedback-rating]:last-child>[data-slot=feedback-choice]:first-child]:rounded-es-(--feedback-corner) [&>[data-slot=feedback-rating]:last-child>[data-slot=feedback-choice]:last-child]:rounded-ee-(--feedback-corner) [&>[data-slot=feedback-rating]:first-child>[role=group]:first-child>[data-slot=feedback-choice]:first-child]:rounded-ss-(--feedback-corner) [&>[data-slot=feedback-rating]:first-child>[role=group]:first-child>[data-slot=feedback-choice]:last-child]:rounded-se-(--feedback-corner) [&>[data-slot=feedback-rating]:last-child>[role=group]:last-child>[data-slot=feedback-choice]:first-child]:rounded-es-(--feedback-corner) [&>[data-slot=feedback-rating]:last-child>[role=group]:last-child>[data-slot=feedback-choice]:last-child]:rounded-ee-(--feedback-corner)",
  rating: "grid w-full grid-cols-5",
  thumbsRating: "grid-cols-2",
  starsRating: "[--feedback-icon-size:1.125rem]",
  inlineStarsRating: "[--feedback-icon-size:1.125rem]",
  inlineRating: "flex w-auto items-center gap-0.5",
  inlineConfirm:
    "size-[var(--feedback-target)] shrink-0 rounded-full border-transparent bg-[var(--feedback-primary)] text-[var(--feedback-primary-foreground)] shadow-(--feedback-action-shadow) hover:bg-[var(--feedback-primary)] hover:brightness-95 disabled:opacity-70 [&_svg]:size-4 transition-[transform,opacity] motion-reduce:transition-none",
  nps: "flex w-full min-w-0 flex-col",
  npsBands: "grid w-full grid-cols-3",
  // NPS stacks two rows of segments, so neither can borrow space for its hit
  // area; both are drawn at the full 44 px.
  npsBand:
    "h-11 px-2 font-[family-name:var(--feedback-label-font)] text-sm leading-5 font-medium after:inset-y-0",
  npsScores: "grid w-full border-t border-[var(--feedback-border)]",
  npsChoice: "h-11 text-sm tabular-nums after:inset-y-0",
  inlineNps: "flex flex-col items-end gap-1",
  inlineNpsRow: "flex flex-wrap items-center justify-end gap-0.5",
  inlineBand:
    "w-auto px-3 font-[family-name:var(--feedback-label-font)] text-[0.8125rem] leading-4 font-medium",
  npsSelected:
    "bg-[var(--feedback-primary)] text-[var(--feedback-primary-foreground)] hover:bg-[var(--feedback-primary)] hover:text-[var(--feedback-primary-foreground)] dark:bg-[var(--feedback-primary)] dark:hover:bg-[var(--feedback-primary)]",
  choice:
    "group/choice relative min-w-0 shrink-0 border-0 p-0 text-[var(--feedback-muted)] shadow-none transition-[transform,opacity] duration-150 hover:bg-[var(--feedback-hover)] hover:text-[var(--feedback-foreground)] dark:hover:bg-[var(--feedback-hover)] disabled:opacity-45 motion-reduce:transition-none",
  // A segment fills its cell, so its focus ring sits inside the outline. Its
  // hit area reaches 8 px above the 36 px segment into the space over the
  // outline, never down into the note.
  segment:
    "h-[var(--feedback-target)] w-full rounded-none after:absolute after:inset-x-0 after:inset-y-0 after:-top-2 border-0 border-s border-[var(--feedback-border)] first:border-s-0 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--feedback-ring)]",
  segmentSelected:
    "bg-[var(--feedback-pick)] text-[var(--feedback-foreground)] hover:bg-[var(--feedback-pick)] dark:bg-[var(--feedback-pick)] dark:hover:bg-[var(--feedback-pick)]",
  thumbChoice:
    "gap-2 px-3 [--feedback-icon-size:1.125rem] font-[family-name:var(--feedback-label-font)] text-sm leading-5 font-medium",
  inlineChoice:
    "size-[var(--feedback-target)] rounded-full after:absolute after:-inset-x-px after:-inset-y-1.5",
  selected:
    "bg-[var(--feedback-selected)] text-[var(--feedback-selected-foreground)] shadow-(--feedback-selected-shadow) hover:bg-[var(--feedback-selected)] hover:text-[var(--feedback-selected-foreground)] dark:bg-[var(--feedback-selected)] dark:hover:bg-[var(--feedback-selected)]",
  thumbLabel: "min-w-0 truncate",
  filledStar: "text-[var(--feedback-star)] hover:text-[var(--feedback-star)]",
  submittedChoice: "disabled:opacity-100",
  glyph:
    "pointer-events-none inline-flex size-[var(--feedback-glyph-size)] shrink-0 select-none items-center justify-center text-[length:var(--feedback-emoji-size)] leading-none grayscale transition-[transform,opacity] duration-150 motion-reduce:transition-none [&_img]:size-full [&_img]:object-contain [&_svg]:size-[var(--feedback-icon-size)]! [&_svg]:stroke-[length:var(--feedback-icon-stroke)] group-hover/choice:grayscale-0 group-data-[state=selected]/choice:grayscale-0",
  filledGlyph: "grayscale-0 [&_svg]:fill-current",
  field:
    "flex min-w-0 flex-col border-t border-[var(--feedback-border)] first:border-t-0",
  inlineField: "border-t-0 px-2 pb-2.5 group-data-[state=done]/feedback:hidden",
  // The inline note is the same outlined field as the card's response group,
  // with the same ring outside it on focus.
  inlineInput:
    "rounded-[var(--feedback-well-radius)] border border-[var(--feedback-border)] bg-[var(--feedback-input)] shadow-none focus-visible:border focus-visible:border-[var(--feedback-border)] focus-visible:ring-2 focus-visible:ring-[var(--feedback-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--feedback-surface)] dark:bg-[var(--feedback-input)]",
  label: "sr-only",
  // Inside the response group the field has no box of its own.
  input:
    "h-[var(--feedback-input-height)] min-h-0 field-sizing-fixed w-full resize-none rounded-none border-0 bg-transparent px-3 py-2.5 text-base leading-5 text-[var(--feedback-foreground)] shadow-(--feedback-input-shadow) placeholder:text-[var(--feedback-muted)] focus-visible:border-0 focus-visible:ring-0 md:text-sm dark:bg-transparent transition-none",
  surveyOptions: "flex min-w-0 flex-col",
  surveyOption:
    "h-auto min-h-11 w-full min-w-0 justify-start gap-3 rounded-none border-s-0 border-t first:border-t-0 px-3 py-2 text-left text-sm leading-5 font-normal whitespace-normal [overflow-wrap:anywhere] text-[var(--feedback-foreground)] hover:bg-[var(--feedback-hover)] disabled:opacity-60 after:hidden transition-[transform,opacity] motion-reduce:transition-none",
  surveyRadio:
    "size-4 shrink-0 rounded-full border border-[var(--feedback-border)] bg-[var(--feedback-input)]",
  surveyRadioSelected:
    "border-[var(--feedback-primary)] bg-[var(--feedback-primary)] after:mx-auto after:my-1 after:block after:size-1.5 after:rounded-full after:bg-[var(--feedback-primary-foreground)]",
  context:
    "border-t border-[var(--feedback-border)] bg-[var(--feedback-well)] px-3 py-2 text-xs leading-4 text-[var(--feedback-muted)] [overflow-wrap:anywhere]",
  footer: "flex min-w-0 flex-col gap-3",
  inlineFooter: "flex min-w-0 flex-col",
  // Actions sit in a full-bleed strip with a quiet tint and a hairline above,
  // so the choice and note above stay the focus.
  strip:
    "-mx-[var(--feedback-inset)] -mb-[var(--feedback-inset)] mt-1 flex min-w-0 flex-col rounded-b-[var(--feedback-radius)] border-t border-[var(--feedback-border)] bg-[var(--feedback-well)] px-[var(--feedback-inset)] py-3",
  inlineStrip:
    "flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 rounded-b-[var(--feedback-radius)] border-t border-[var(--feedback-border)] bg-[var(--feedback-well)] p-2",
  hint: "me-auto ps-2 text-xs leading-4 text-[var(--feedback-muted)]",
  actions: "grid min-w-0 auto-cols-fr grid-flow-col gap-3",
  inlineActions: "flex items-center gap-2",
  action:
    "relative h-auto min-h-[var(--feedback-action-height)] min-w-0 gap-2 rounded-[var(--feedback-control-radius)] px-4 py-2 text-sm leading-5 font-medium whitespace-normal [overflow-wrap:anywhere] after:absolute after:inset-x-0 after:-inset-y-1 transition-[transform,opacity] motion-reduce:transition-none",
  compactAction: "px-3 py-1 text-[0.8125rem] leading-4 after:-inset-y-1.5",
  submit:
    "border-transparent bg-[var(--feedback-primary)] text-[var(--feedback-primary-foreground)] shadow-(--feedback-action-shadow) hover:bg-[var(--feedback-primary)] hover:brightness-95",
  cancel:
    "border-[var(--feedback-border)] bg-[var(--feedback-input)] text-[var(--feedback-foreground)] shadow-(--feedback-action-shadow) hover:bg-[var(--feedback-well)] hover:text-[var(--feedback-foreground)] dark:border-[var(--feedback-border)] dark:bg-[var(--feedback-input)] dark:hover:bg-[var(--feedback-well)]",
  success:
    "flex min-h-[var(--feedback-action-height)] flex-col items-center justify-center gap-0.5 text-center text-sm leading-5 text-[var(--feedback-foreground)] [overflow-wrap:anywhere]",
  successBadge:
    "mb-1.5 flex size-7 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--feedback-success)_14%,transparent)] text-[var(--feedback-success)] [&_svg]:size-4",
  successTitle: "font-semibold",
  successDescription: "text-[var(--feedback-muted)]",
  inlineSuccess:
    "min-h-12 flex-row justify-start gap-2.5 ps-3 pe-4.5 text-start",
  inlineSuccessBadge: "mb-0 size-6 [&_svg]:size-3.5",
  statusIcon: "size-4 shrink-0 text-[var(--feedback-success)]",
  error:
    "flex items-start gap-1.5 text-[0.8125rem] leading-[1.125rem] text-[var(--feedback-error)] [overflow-wrap:anywhere]",
  stackedError: "-mt-1",
  inlineError: "-mt-0.5 px-2.5 pb-2.5",
  inlineConfirmFooter: "flex min-w-0 flex-col px-4 pb-2.5",
  errorIcon: "mt-0.5 size-3.5 shrink-0",
  close:
    "absolute top-3 right-3 z-20 size-7 rounded-[var(--feedback-control-radius)] text-[var(--feedback-muted)] after:absolute after:-inset-2 hover:bg-[var(--feedback-hover)] hover:text-[var(--feedback-foreground)] dark:hover:bg-[var(--feedback-hover)] transition-[transform,opacity] motion-reduce:transition-none",
  inlineClose: "top-2 right-2 size-8",
  closeHeader:
    "[&>[data-slot=feedback-header]]:pr-9 [&>[data-slot=feedback-title]]:pr-9 [&:not(:has(>[data-slot=feedback-header],>[data-slot=feedback-title]))]:pt-10",
  inlineCloseBar: "[&>[data-slot=feedback-bar]]:pe-11",
  // Response, Toast and Selection feedback.
  choiceSpinner:
    "size-[var(--feedback-icon-size)] animate-spin text-[var(--feedback-muted)] motion-reduce:animate-none",
  thanksTitle:
    "text-sm leading-5 font-semibold text-[var(--feedback-foreground)]",
  responseRoot:
    "flex w-full max-w-[var(--feedback-max-width)] flex-col gap-2 font-[family-name:var(--feedback-font)] text-sm leading-5 text-[var(--feedback-foreground)]",
  // 32 px icons with a 44 px hit area, sized to sit beside a host's own
  // Copy and Regenerate buttons.
  responseThumb:
    "relative size-8 rounded-[var(--feedback-control-radius)] text-[var(--feedback-muted)] after:absolute after:-inset-1.5 hover:bg-[var(--feedback-hover)] hover:text-[var(--feedback-foreground)] disabled:opacity-100 transition-[transform,opacity] motion-reduce:transition-none",
  responseThumbPicked: "text-[var(--feedback-foreground)]",
  responseThanks: "ms-1.5 text-xs leading-4 text-[var(--feedback-muted)]",
  responsePanel:
    "flex flex-col gap-3 rounded-[var(--feedback-radius)] bg-[var(--feedback-surface)] p-4 shadow-(--feedback-shadow)",
  chips: "flex flex-wrap gap-1.5 p-2",
  chip: "h-auto min-h-8 rounded-full border-[var(--feedback-border)] bg-transparent px-3 py-1 text-[0.8125rem] leading-4 font-normal shadow-none whitespace-normal after:absolute after:-inset-y-1.5 after:inset-x-0 hover:bg-[var(--feedback-hover)] dark:border-[var(--feedback-border)] dark:bg-transparent",
  toastRoot:
    "fixed inset-x-4 bottom-4 z-50 font-[family-name:var(--feedback-font)] text-sm leading-5 text-[var(--feedback-foreground)] sm:inset-x-auto sm:right-4 sm:w-[23rem]",
  toast:
    "flex min-h-14 items-center gap-2 rounded-[var(--feedback-radius)] bg-[var(--feedback-surface)] py-2 ps-4 pe-2 shadow-(--feedback-shadow-raised)",
  toastClose:
    "relative size-8 rounded-[var(--feedback-control-radius)] text-[var(--feedback-muted)] after:absolute after:-inset-1.5 hover:bg-[var(--feedback-hover)] hover:text-[var(--feedback-foreground)]",
  selectionToolbar:
    "fixed z-50 flex items-center gap-0.5 rounded-[var(--feedback-radius)] bg-[var(--feedback-surface)] p-1 font-[family-name:var(--feedback-font)] text-[var(--feedback-foreground)] shadow-(--feedback-shadow-raised)",
  selectionAction:
    "relative h-8 gap-1.5 rounded-[var(--feedback-control-radius)] px-2.5 text-[0.8125rem] leading-4 font-medium after:absolute after:inset-x-0 after:-inset-y-1.5 hover:bg-[var(--feedback-hover)]",
  selectionDivider: "h-4 w-px bg-[var(--feedback-border)]",
  selectionPanel:
    "fixed z-50 flex w-[min(20rem,calc(100vw-1rem))] flex-col gap-3 rounded-[var(--feedback-radius)] bg-[var(--feedback-surface)] p-4 font-[family-name:var(--feedback-font)] text-sm leading-5 text-[var(--feedback-foreground)] shadow-(--feedback-shadow-raised)",
  selectionQuote:
    "line-clamp-3 border-s-2 border-[var(--feedback-border)] ps-3 text-[var(--feedback-muted)] [overflow-wrap:anywhere]",
} as const;
