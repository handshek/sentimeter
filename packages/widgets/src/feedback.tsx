"use client";

import * as React from "react";

import { Button, buttonVariants } from "@workspace/ui/components/button";
import { IconPlaceholder } from "@workspace/ui/components/icon-placeholder";
import { Textarea } from "@workspace/ui/components/textarea";
import { cn } from "@workspace/ui/lib/utils";

type FeedbackState = "idle" | "picked" | "sending" | "error" | "sent";
type FeedbackVariant = "card" | "inline";
type FeedbackNoteWhen = "picked" | "negative" | "always";

type FeedbackTone = "negative" | "neutral" | "positive";

/** A number for a score, or a stable id such as `"too-expensive"` for a reason. */
type FeedbackValue = string | number;

/** One answer a picker offers. `tone` decides whether a `negative` note opens. */
type FeedbackChoiceData = {
  value: FeedbackValue;
  label: string;
  tone: FeedbackTone;
};

/**
 * `value`, `label` and `tone` describe the first pick; with `multiple`
 * options, `choices` holds every pick in the order they were made.
 */
type FeedbackSubmission = FeedbackChoiceData & {
  /** Empty when the person skipped the note. */
  note: string;
  choices: FeedbackChoiceData[];
};

type FeedbackContextValue = {
  variant: FeedbackVariant;
  state: FeedbackState;
  /** The first pick's value, or null before a pick. */
  value: FeedbackValue | null;
  /** Every picked value, in the order they were picked. */
  values: readonly FeedbackValue[];
  /** The first pick, or null before a pick. */
  choice: FeedbackChoiceData | null;
  /** Every pick, in the order they were picked. */
  choices: FeedbackChoiceData[];
  /** The picked option's own note prompt, when exactly one is picked. */
  notePrompt: string | undefined;
  note: string;
  error: unknown;
  noteOpen: boolean;
  noteRequired: boolean;
  submitOnPick: boolean;
  disabled: boolean;
  ids: { title: string; description: string; error: string };
  parts: ReadonlySet<string>;
  /** Changes the pick without sending, even with submitOnPick. */
  setValue: (value: FeedbackValue | null) => void;
  /** Replaces every pick at once, for pickers that allow several. */
  setValues: (values: readonly FeedbackValue[]) => void;
  /** Picks a choice; with submitOnPick this also sends it. */
  pick: (value: FeedbackValue) => void;
  /** Adds or removes one pick among several. Never sends. */
  toggle: (value: FeedbackValue) => void;
  setNote: (note: string) => void;
  send: () => void;
  /** Undoes the pick; whatever was typed comes back on the next pick. */
  cancel: () => void;
  reset: () => void;
  register: (part: string, config?: NoteConfig) => () => void;
  registerChoice: (choice: RegisteredChoice) => () => void;
  /** True once, after a send that began with focus in the widget. */
  takeThanksFocus: () => boolean;
};

type RegisteredChoice = { choice: FeedbackChoiceData; notePrompt?: string };

type NoteConfig = { when: FeedbackNoteWhen; required: boolean };

const FeedbackContext = React.createContext<FeedbackContextValue | null>(null);

function useFeedbackContext() {
  const context = React.useContext(FeedbackContext);
  if (!context) {
    throw new Error("Feedback parts must be used within <Feedback>.");
  }
  return context;
}

/** Reads the widget from any child, for parts you write yourself. */
function useFeedback() {
  const context = React.useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within <Feedback>.");
  }
  const { variant, state, value, values, choice, choices } = context;
  const { note, error, noteOpen, noteRequired } = context;
  const { setValue, setValues, setNote, send, cancel, reset } = context;
  return {
    variant,
    state,
    value,
    values,
    choice,
    choices,
    note,
    error,
    noteOpen,
    /** True while an open note must have text before Send. */
    noteRequired,
    setValue,
    setValues,
    setNote,
    send,
    cancel,
    reset,
  };
}

// Host handlers run through this, so one that throws is logged and the widget
// keeps working.
function notify<Args extends unknown[]>(
  callback: ((...args: Args) => unknown) | undefined,
  ...args: Args
) {
  try {
    callback?.(...args);
  } catch (error) {
    console.error("Feedback: a handler threw", error);
  }
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function usePart(part: string, config?: NoteConfig) {
  const context = React.useContext(FeedbackContext);
  const register = context?.register;
  const when = config?.when;
  const required = config?.required;
  useIsomorphicLayoutEffect(() => {
    if (!register) return;
    return register(
      part,
      when === undefined ? undefined : { when, required: required ?? false },
    );
  }, [register, part, when, required]);
  return context;
}

type Preset = readonly (FeedbackChoiceData & {
  glyph: React.ReactNode;
  /** Shown for a selected choice, including every star up to the rating. */
  filledGlyph?: React.ReactNode;
})[];

const FACES = [
  {
    value: 1,
    tone: "negative",
    label: "Awful",
    emoji: "😠",
    glyph: (
      <IconPlaceholder
        lucide="AngryIcon"
        tabler="IconMoodAngry"
        hugeicons="AngryIcon"
        phosphor="SmileyAngryIcon"
        remixicon="RiEmotionUnhappyLine"
        aria-hidden="true"
      />
    ),
  },
  {
    value: 2,
    tone: "negative",
    label: "Bad",
    emoji: "🙁",
    glyph: (
      <IconPlaceholder
        lucide="FrownIcon"
        tabler="IconMoodSad"
        hugeicons="SadIcon"
        phosphor="SmileySadIcon"
        remixicon="RiEmotionSadLine"
        aria-hidden="true"
      />
    ),
  },
  {
    value: 3,
    tone: "neutral",
    label: "Okay",
    emoji: "😐",
    glyph: (
      <IconPlaceholder
        lucide="MehIcon"
        tabler="IconMoodEmpty"
        hugeicons="NeutralIcon"
        phosphor="SmileyMehIcon"
        remixicon="RiEmotionNormalLine"
        aria-hidden="true"
      />
    ),
  },
  {
    value: 4,
    tone: "positive",
    label: "Good",
    emoji: "🙂",
    glyph: (
      <IconPlaceholder
        lucide="SmileIcon"
        tabler="IconMoodSmile"
        hugeicons="SmileIcon"
        phosphor="SmileyIcon"
        remixicon="RiEmotionHappyLine"
        aria-hidden="true"
      />
    ),
  },
  {
    value: 5,
    tone: "positive",
    label: "Great",
    emoji: "😄",
    glyph: (
      <IconPlaceholder
        lucide="LaughIcon"
        tabler="IconMoodHappy"
        hugeicons="LaughIcon"
        phosphor="SmileyWinkIcon"
        remixicon="RiEmotionLaughLine"
        aria-hidden="true"
      />
    ),
  },
] as const;

const ICON_FACES: Preset = FACES.map(({ value, label, tone, glyph }) => ({
  value,
  label,
  tone,
  glyph,
}));
const EMOJI_FACES: Preset = FACES.map(({ emoji, ...face }) => ({
  ...face,
  glyph: emoji,
}));

const STAR = (
  <IconPlaceholder
    lucide="StarIcon"
    tabler="IconStar"
    hugeicons="StarIcon"
    phosphor="StarIcon"
    remixicon="RiStarLine"
    aria-hidden="true"
  />
);

// Phosphor and Remix draw their outlines as filled shapes, so picked glyphs
// need their solid versions. Other libraries ignore `weight`, which is spread
// because their types lack it.
const phosphorSolid: object = { weight: "fill" };
const FILLED_STAR = (
  <IconPlaceholder
    lucide="StarIcon"
    tabler="IconStar"
    hugeicons="StarIcon"
    phosphor="StarIcon"
    remixicon="RiStarFill"
    aria-hidden="true"
    {...phosphorSolid}
  />
);

const STARS: Preset = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: value === 1 ? "1 star" : `${value} stars`,
  tone: value <= 2 ? "negative" : value === 3 ? "neutral" : "positive",
  glyph: STAR,
  filledGlyph: FILLED_STAR,
}));

const THUMBS: Preset = [
  {
    value: 1,
    label: "Yes",
    tone: "positive",
    glyph: (
      <IconPlaceholder
        lucide="ThumbsUpIcon"
        tabler="IconThumbUp"
        hugeicons="ThumbsUpIcon"
        phosphor="ThumbsUpIcon"
        remixicon="RiThumbUpLine"
        aria-hidden="true"
      />
    ),
    filledGlyph: (
      <IconPlaceholder
        lucide="ThumbsUpIcon"
        tabler="IconThumbUpFilled"
        hugeicons="ThumbsUpIcon"
        phosphor="ThumbsUpIcon"
        remixicon="RiThumbUpFill"
        aria-hidden="true"
        fill="currentColor"
        {...phosphorSolid}
      />
    ),
  },
  {
    value: 2,
    label: "No",
    tone: "negative",
    glyph: (
      <IconPlaceholder
        lucide="ThumbsDownIcon"
        tabler="IconThumbDown"
        hugeicons="ThumbsDownIcon"
        phosphor="ThumbsDownIcon"
        remixicon="RiThumbDownLine"
        aria-hidden="true"
      />
    ),
    filledGlyph: (
      <IconPlaceholder
        lucide="ThumbsDownIcon"
        tabler="IconThumbDownFilled"
        hugeicons="ThumbsDownIcon"
        phosphor="ThumbsDownIcon"
        remixicon="RiThumbDownFill"
        aria-hidden="true"
        fill="currentColor"
        {...phosphorSolid}
      />
    ),
  },
];

// Numbers are drawn as elements rather than strings, so they keep the
// regular weight that word glyphs don't, and gain medium only when picked.
const SCALE: Preset = Array.from({ length: 11 }, (_, value) => ({
  value,
  label: String(value),
  tone: value <= 6 ? "negative" : value <= 8 ? "neutral" : "positive",
  glyph: (
    <span className="text-[0.8125rem] tabular-nums group-has-checked/choice:font-medium">
      {value}
    </span>
  ),
}));

// A steep ease-out shows most of an entrance in its first frames. Reduced
// motion keeps the fade and drops any movement. Focus landing mid-fade ends
// the fade, so a focus ring never shows faded.
const enterMotion =
  "animate-in fade-in-0 duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] has-focus-visible:animate-none";

// Forced colors (Windows High Contrast) drop the ring's box-shadow and the
// pick's translucent tint, so there focus draws an outline and a pick fills
// with the system highlight. A pick opts out of forcing, which would otherwise
// lay a Canvas backplate under its text.
const forcedColors =
  "forced-colors:has-checked:bg-[color:Highlight] forced-colors:has-checked:border-[color:CanvasText] forced-colors:has-checked:text-[color:HighlightText] forced-colors:has-checked:forced-color-adjust-none forced-colors:has-focus-visible:outline-2 forced-colors:has-focus-visible:-outline-offset-2 forced-colors:has-focus-visible:outline-[color:CanvasText]";

// A pick and keyboard focus share the host's primary. The tint fills a pick and
// is the soft band around a focused note; the focus line is strong enough to
// read at 3:1. It leans toward the text color, so a dark primary still shows on
// a dark card.
const colors =
  "[--feedback-focus:color-mix(in_oklab,var(--primary)_46%,var(--foreground)_22%)] [--feedback-tint:color-mix(in_oklab,var(--primary)_18%,transparent)] dark:[--feedback-focus:color-mix(in_oklab,var(--primary)_56%,var(--foreground)_30%)] dark:[--feedback-tint:color-mix(in_oklab,var(--primary)_24%,transparent)]";

// A pick is the tint inside a fainter edge. It is its own layer, so it can
// slide to the next pick.
const pick =
  "pointer-events-none absolute rounded-[inherit] bg-(--feedback-tint) inset-ring inset-ring-[color-mix(in_oklab,var(--primary)_14%,var(--foreground)_6%)] opacity-0 group-has-checked/choice:opacity-100 forced-colors:hidden";

// The card's pickers share one outline with the note attached under it. While
// the note has keyboard focus, the ring spans both halves. Its radius steps
// down from the card's, and a contact shadow seats it on the card.
const outline =
  "rounded-md border border-input bg-card shadow-xs dark:bg-background group-data-[note=open]/feedback:rounded-b-none group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-(--feedback-focus) group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-b-input group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-3 group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-(--feedback-tint) group-has-[[data-slot=feedback-note]:focus-visible]/feedback:[clip-path:inset(-3px_-3px_0_-3px)]";

// Every class that differs between the card and the inline bar sits here, side
// by side, so a change to one layout is made next to the other.
const layouts = {
  // The card starts text and controls on one edge, 12px in. The bar insets
  // controls 8px and text 16px, so the title clears the pill's round end. The
  // card's 12px sides and bottom match the title's visible top,
  // which its line height pushes about 5px below the 8px padding. On one line
  // the bar is a pill; once its choices wrap under the title, or the note
  // opens, it takes the card's corners. Open, it is at least 288px wide, so a
  // short title can't squeeze the note and its buttons. Open with no note,
  // the footer keeps 8px below the choices, as the bar's own padding did.
  root: {
    card: "max-w-84 flex-col gap-2 rounded-xl px-3 pt-2 pb-3 data-[state=sent]:justify-center",
    inline:
      "w-fit flex-row flex-wrap items-center rounded-4xl py-2 data-[expanded=true]:min-w-[min(100%,18rem)] data-[expanded=true]:rounded-xl data-[expanded=true]:pb-0 data-[wrapped=true]:rounded-xl",
  },
  title: { card: "", inline: "min-w-0 grow py-0.5 ps-4 pe-1" },
  choices: {
    card: `grid auto-cols-fr grid-flow-col ${outline}`,
    inline: "flex items-center gap-0.5 px-2",
  },
  // The card's 40px choice and the bar's 32px circle both reach 44px tall
  // through ::after. The bar's areas meet in the 2px gap instead of
  // overlapping, so each press lands on the circle nearest to it.
  choice: {
    card: "h-10 border-s border-border after:absolute after:inset-x-0 after:-top-1 after:bottom-0 first:rounded-s-[inherit] first:border-s-0 last:rounded-e-[inherit] has-focus-visible:ring-inset",
    inline:
      "size-8 rounded-full after:absolute after:-inset-x-px after:-inset-y-1.5 first:after:-start-1.5 last:after:-end-1.5",
  },
  // In the card a pick's edge replaces the lines around it instead of doubling
  // them.
  pick: { card: "-inset-px", inline: "inset-0" },
  // The card lists options as rows. The bar wraps them as chips on a line of
  // their own; unlike the note, they widen the bar up to its container.
  options: {
    card: `flex flex-col ${outline}`,
    inline: "flex min-w-0 basis-full flex-wrap gap-x-1.5 gap-y-2 px-2 pt-2",
  },
  // Stacked rows can't borrow a neighbour's space for a hit area, so each row
  // is 44px itself. Chip rows sit 44px apart, so a 36px chip's ::after reaches
  // 44px without overlapping the row below.
  option: {
    card: "min-h-11 gap-2.5 border-t border-border px-3 py-2.5 first:rounded-t-[inherit] first:border-t-0 last:rounded-b-[inherit] not-has-checked:hover:bg-foreground/3 has-focus-visible:ring-inset",
    inline:
      "min-h-9 max-w-full rounded-full border border-input px-3 py-1.5 after:absolute after:-inset-x-0.75 after:-inset-y-1 after:rounded-full not-has-checked:hover:bg-foreground/5",
  },
  noteField: { card: "-mt-2", inline: "w-0 min-w-full pt-2 pb-2.5" },
  note: {
    card: "rounded-t-none border-t-0 shadow-xs focus-visible:ring-3 focus-visible:ring-(--feedback-tint) focus-visible:[clip-path:inset(0_-3px_-3px_-3px)]",
    inline:
      "mx-2 w-auto rounded-sm shadow-xs focus-visible:ring-3 focus-visible:ring-(--feedback-tint)",
  },
  error: {
    card: "",
    inline:
      "w-0 min-w-full pb-2.5 group-data-[note=closed]/feedback:pt-2 [&>:first-child]:ms-4 [&>:last-child]:me-4",
  },
  footer: {
    card: "-mx-3 mt-0.5 -mb-3 bg-muted/60 px-3 py-2.5",
    inline:
      "w-0 min-w-full border-t bg-muted/50 py-2.5 group-data-[note=closed]/feedback:[:not([data-slot=feedback-error])+&]:mt-2 [&>:first-child]:ms-2.5 [&>:last-child]:me-2.5",
  },
  send: { card: "px-3.5", inline: "" },
  thanks: {
    card: "flex-col justify-center gap-2 py-4 text-center",
    inline: "gap-2.5 py-0.5 ps-3 pe-4.5",
  },
  thanksBadge: {
    card: "size-8 [&_svg]:size-4",
    inline: "size-6 [&_svg]:size-3.5",
  },
} satisfies Record<string, Record<FeedbackVariant, string>>;

type FeedbackProps = Omit<
  React.ComponentProps<"div">,
  "onSubmit" | "defaultValue"
> & {
  /** `card` (default) is a stacked card; `inline` is a one-line bar. */
  variant?: FeedbackVariant;
  /** Saves the feedback. Throw or reject to show the error and Retry. */
  onSubmit?: (feedback: FeedbackSubmission) => void | Promise<void>;
  /** Sends as soon as a choice is picked, with no note or footer. */
  submitOnPick?: boolean;
  /** The pick. With `multiple` options, use `useFeedback().values` instead. */
  value?: FeedbackValue | null;
  defaultValue?: FeedbackValue | null;
  /**
   * Called with the first pick, or null. Written as a method so a handler
   * typed for numbers alone still fits.
   */
  onValueChange?(value: FeedbackValue | null): void;
  disabled?: boolean;
};

const NO_PICKS: readonly FeedbackValue[] = [];

// Some shadcn styles, such as Lyra and Sera, square their components in each
// file and leave --radius alone. A host whose Button is square gets a widget
// with no radius, so the two match.
function hostIsSquare() {
  return /(^|\s)rounded-none(\s|$)/.test(buttonVariants());
}

function Feedback({
  variant = "card",
  onSubmit,
  submitOnPick = false,
  value,
  defaultValue = null,
  onValueChange,
  disabled = false,
  className,
  style,
  children,
  ref,
  ...props
}: FeedbackProps) {
  const id = React.useId();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  // Each send gets a number; a reset bumps it so a late reply is ignored.
  const request = React.useRef(0);
  const thanksFocus = React.useRef(false);
  const [uncontrolledValues, setUncontrolledValues] = React.useState<
    readonly FeedbackValue[]
  >(defaultValue === null ? NO_PICKS : [defaultValue]);
  const picks = React.useMemo(
    () =>
      value === undefined
        ? uncontrolledValues
        : value === null
          ? NO_PICKS
          : [value],
    [value, uncontrolledValues],
  );
  const picked = picks[0] ?? null;
  const [note, setNote] = React.useState("");
  const [status, setStatus] = React.useState<
    "open" | "sending" | "error" | "sent"
  >("open");
  const [error, setError] = React.useState<unknown>(null);
  // The card keeps its height when the thank-you replaces it, so the page
  // around it does not jump up.
  const [sentHeight, setSentHeight] = React.useState<number | null>(null);
  const [parts, setParts] = React.useState<ReadonlySet<string>>(new Set());
  const [noteConfig, setNoteConfig] = React.useState<NoteConfig | null>(null);
  const [registry, setRegistry] = React.useState<
    ReadonlyMap<FeedbackValue, RegisteredChoice>
  >(new Map());
  const sending = React.useRef(false);

  const register = React.useCallback((part: string, config?: NoteConfig) => {
    setParts((current) => new Set(current).add(part));
    if (config) setNoteConfig(config);
    return () => {
      setParts((current) => {
        const next = new Set(current);
        next.delete(part);
        return next;
      });
      if (config) setNoteConfig(null);
    };
  }, []);

  const registerChoice = React.useCallback((entry: RegisteredChoice) => {
    const key = entry.choice.value;
    setRegistry((current) => new Map(current).set(key, entry));
    return () => {
      setRegistry((current) => {
        if (current.get(key) !== entry) return current;
        const next = new Map(current);
        next.delete(key);
        return next;
      });
    };
  }, []);

  const choiceFor = React.useCallback(
    (next: FeedbackValue): FeedbackChoiceData =>
      registry.get(next)?.choice ?? {
        value: next,
        label: String(next),
        tone: "neutral",
      },
    [registry],
  );
  const choices = React.useMemo(() => picks.map(choiceFor), [picks, choiceFor]);
  const choice = choices[0] ?? null;
  const notePrompt =
    picks.length === 1 && picked !== null
      ? registry.get(picked)?.notePrompt
      : undefined;

  const setValues = React.useCallback(
    (next: readonly FeedbackValue[]) => {
      if (value === undefined) setUncontrolledValues(next);
      notify(onValueChange, next[0] ?? null);
    },
    [value, onValueChange],
  );
  const setValue = React.useCallback(
    (next: FeedbackValue | null) =>
      setValues(next === null ? NO_PICKS : [next]),
    [setValues],
  );
  const toggle = React.useCallback(
    (next: FeedbackValue) =>
      setValues(
        picks.includes(next)
          ? picks.filter((pick) => pick !== next)
          : [...picks, next],
      ),
    [picks, setValues],
  );

  const noteOpen =
    !submitOnPick &&
    noteConfig !== null &&
    status !== "sent" &&
    (noteConfig.when === "always" ||
      (choice !== null &&
        (noteConfig.when === "picked" ||
          (noteConfig.when === "negative" &&
            choices.some((each) => each.tone === "negative")))));

  const deliver = React.useCallback(
    async (submission: FeedbackSubmission) => {
      if (sending.current || disabled) return;
      sending.current = true;
      const current = ++request.current;
      const root = rootRef.current;
      const focusStarted = Boolean(root?.contains(document.activeElement));
      setStatus("sending");
      setError(null);
      try {
        if (onSubmit) {
          // onSubmit is the save itself, not an observer: its failure is the
          // error state, so it is awaited rather than isolated.
          // eslint-disable-next-line no-restricted-syntax
          await onSubmit(submission);
        } else {
          console.info(
            "[Feedback] No onSubmit, so nothing was saved. Pass onSubmit={(feedback) => …} to store",
            submission,
          );
        }
        if (current !== request.current) return;
        // Move focus to the thank-you only if it hasn't gone elsewhere.
        const active = document.activeElement;
        thanksFocus.current =
          focusStarted &&
          (active === document.body || Boolean(root?.contains(active)));
        setSentHeight(
          variant === "card" && root
            ? root.getBoundingClientRect().height
            : null,
        );
        setStatus("sent");
      } catch (caught) {
        if (current !== request.current) return;
        setError(caught);
        setStatus("error");
      } finally {
        if (current === request.current) sending.current = false;
      }
    },
    [onSubmit, disabled, variant],
  );

  const send = React.useCallback(() => {
    if (choice === null) return;
    // A note the person can no longer see is never sent.
    const visibleNote = noteOpen ? note.trim() : "";
    void deliver({ ...choice, note: visibleNote, choices });
  }, [deliver, choice, choices, note, noteOpen]);

  const pick = React.useCallback(
    (next: FeedbackValue) => {
      setValue(next);
      if (!submitOnPick) return;
      const entry = choiceFor(next);
      void deliver({ ...entry, note: "", choices: [entry] });
    },
    [setValue, submitOnPick, deliver, choiceFor],
  );

  // Cancel removes the button that had focus, so focus returns to the choices.
  const focusChoices = React.useRef(false);
  const cancel = React.useCallback(() => {
    if (sending.current || status === "sent") return;
    focusChoices.current = true;
    setValue(null);
    setError(null);
    setStatus("open");
  }, [setValue, status]);

  const reset = React.useCallback(() => {
    request.current += 1;
    sending.current = false;
    setValue(null);
    setNote("");
    setError(null);
    setStatus("open");
  }, [setValue]);

  const state: FeedbackState =
    status === "open" ? (picked === null ? "idle" : "picked") : status;

  React.useEffect(() => {
    if (state !== "idle" || !focusChoices.current) return;
    focusChoices.current = false;
    rootRef.current
      ?.querySelector<HTMLInputElement>(
        'input[type="radio"]:not(:disabled), input[type="checkbox"]:not(:disabled)',
      )
      ?.focus();
  }, [state]);
  const expanded =
    noteOpen ||
    (!submitOnPick && picked !== null && status !== "sent") ||
    status === "error";

  // A flex row can't style itself by whether it wrapped, so the bar checks
  // whether its choices sit below its title and squares its corners if so.
  const [wrapped, setWrapped] = React.useState(false);
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (variant !== "inline" || !root) return;
    const check = () => {
      const title = root.querySelector<HTMLElement>(
        '[data-slot="feedback-title"]',
      );
      const choices = root.querySelector<HTMLElement>(
        '[data-slot="feedback-choices"], [data-slot="feedback-options"]',
      );
      setWrapped(
        Boolean(
          title &&
          choices &&
          choices.offsetTop >= title.offsetTop + title.offsetHeight,
        ),
      );
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(root);
    return () => observer.disconnect();
  }, [variant]);

  const context = React.useMemo<FeedbackContextValue>(
    () => ({
      variant,
      state,
      value: picked,
      values: picks,
      choice,
      choices,
      notePrompt,
      note,
      error,
      noteOpen,
      noteRequired: noteOpen && (noteConfig?.required ?? false),
      submitOnPick,
      disabled,
      ids: {
        title: `${id}-title`,
        description: `${id}-description`,
        error: `${id}-error`,
      },
      parts,
      setValue,
      setValues,
      pick,
      toggle,
      setNote,
      send,
      cancel,
      reset,
      register,
      registerChoice,
      takeThanksFocus: () => {
        const take = thanksFocus.current;
        thanksFocus.current = false;
        return take;
      },
    }),
    [
      variant,
      state,
      picked,
      picks,
      choice,
      choices,
      notePrompt,
      note,
      error,
      noteOpen,
      noteConfig,
      submitOnPick,
      disabled,
      id,
      parts,
      setValue,
      setValues,
      pick,
      toggle,
      send,
      cancel,
      reset,
      register,
      registerChoice,
    ],
  );

  return (
    <FeedbackContext.Provider value={context}>
      <div
        data-slot="feedback"
        data-variant={variant}
        data-state={state}
        data-note={noteOpen ? "open" : "closed"}
        data-expanded={expanded}
        data-wrapped={variant === "inline" ? wrapped : undefined}
        role="group"
        // The title and description leave with the rest once sent, so the
        // group stops pointing at them.
        aria-labelledby={
          parts.has("title") && state !== "sent" ? context.ids.title : undefined
        }
        aria-describedby={
          variant === "card" && parts.has("description") && state !== "sent"
            ? context.ids.description
            : undefined
        }
        aria-busy={state === "sending"}
        style={
          state === "sent" && sentHeight
            ? { minHeight: sentHeight, ...style }
            : style
        }
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        className={cn(
          // One surface for both layouts: a hairline edge and a low contact
          // shadow. On dark cards the top edge catches a little light.
          "group/feedback relative flex w-full bg-card text-sm text-card-foreground shadow-sm ring-1 shadow-black/5 ring-foreground/8 dark:inset-shadow-2xs dark:shadow-black/40 dark:inset-shadow-foreground/5",
          colors,
          layouts.root[variant],
          hostIsSquare() && "[--radius:0px]",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </FeedbackContext.Provider>
  );
}

function FeedbackTitle({ className, ...props }: React.ComponentProps<"p">) {
  const context = usePart("title");
  if (context?.state === "sent") return null;
  return (
    <p
      data-slot="feedback-title"
      id={context?.ids.title}
      className={cn(
        // Plaintext bidi sets a prompt's punctuation by its own language, so an
        // English prompt on a right-to-left page keeps its question mark last.
        "font-heading text-sm leading-5 font-medium text-balance break-words [unicode-bidi:plaintext]",
        layouts.title[context?.variant ?? "card"],
        className,
      )}
      {...props}
    />
  );
}

/** Card only: the inline bar stays one compact line. */
function FeedbackDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const context = usePart("description");
  if (context?.state === "sent" || context?.variant === "inline") return null;
  return (
    <p
      data-slot="feedback-description"
      id={context?.ids.description}
      // -mt-2 cancels the card's gap so the title and this line read as one
      // header; mb-1 then sets that header 12px above the choices.
      className={cn(
        "-mt-2 mb-1 text-[0.8125rem] leading-[1.125rem] text-pretty text-muted-foreground [overflow-wrap:anywhere] [unicode-bidi:plaintext]",
        className,
      )}
      {...props}
    />
  );
}

type ChoicesContextValue = {
  name: string;
  /**
   * Set when a Feedback holds an unnamed picker: its inputs then belong to no
   * form, so a host's form around the widget doesn't submit a generated key.
   */
  form?: string;
  /** Every picked value; one at most unless `multiple`. */
  picks: readonly FeedbackValue[];
  select: (value: FeedbackValue) => void;
  disabled: boolean;
  preset: Preset;
  /** Stars mark every choice up to the pick, not just the pick. */
  through: boolean;
  /** Checkboxes instead of radios, so several can be picked. */
  multiple: boolean;
  variant: FeedbackVariant;
  spinning: boolean;
  /** False while disabled or sending, when a press does nothing. */
  pressable: boolean;
  required?: boolean;
};

const ChoicesContext = React.createContext<ChoicesContextValue | null>(null);

type FeedbackChoicesProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  /** Form field name. Each choice submits its value. */
  name?: string;
  value?: FeedbackValue | null;
  defaultValue?: FeedbackValue | null;
  /** Written as a method so a handler typed for numbers alone still fits. */
  onValueChange?(value: FeedbackValue): void;
  required?: boolean;
  disabled?: boolean;
};

type ChoiceGroupProps = FeedbackChoicesProps & {
  preset: Preset;
  through?: boolean;
  kind?: "choices" | "options";
  multiple?: boolean;
  values?: readonly FeedbackValue[];
  defaultValues?: readonly FeedbackValue[];
  onValuesChange?: (values: FeedbackValue[]) => void;
};

function ChoiceGroup({
  preset,
  through = false,
  kind = "choices",
  multiple = false,
  name,
  value,
  defaultValue = null,
  onValueChange,
  values,
  defaultValues,
  onValuesChange,
  required,
  disabled,
  className,
  children,
  onKeyDown,
  onPointerDown,
  ...props
}: ChoiceGroupProps) {
  const root = usePart("choices");
  const fallbackName = React.useId();
  const initial = (): readonly FeedbackValue[] =>
    multiple
      ? (defaultValues ?? NO_PICKS)
      : defaultValue === null
        ? NO_PICKS
        : [defaultValue];
  const [uncontrolled, setUncontrolled] = React.useState(initial);
  // Arrow keys move and check a native radio. With submitOnPick that must not
  // send, so an arrow only moves the pick and Enter or Space sends it.
  const arrowed = React.useRef(false);
  const group = React.useRef<HTMLDivElement>(null);

  // A pick changed with the pointer slides its tint over from the old choice,
  // starting wherever that tint is now, so quick re-picks never jump. Keyboard
  // picks repeat faster than a slide can finish, so they change at once.
  const pointer = React.useRef(false);
  const tint = React.useRef<HTMLElement | null>(null);
  const picked = root ? root.value : (value ?? uncontrolled[0] ?? null);
  useIsomorphicLayoutEffect(() => {
    const from = tint.current;
    const to =
      group.current?.querySelector<HTMLElement>(
        '[data-checked="true"] > [data-slot="feedback-pick"]',
      ) ?? null;
    tint.current = to;
    if (!from?.isConnected || from === to) return;
    const start = from.getBoundingClientRect();
    // A slide left running would show again if this choice is picked back.
    for (const running of from.getAnimations?.() ?? []) running.cancel();
    if (
      !to ||
      !pointer.current ||
      typeof to.animate !== "function" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const end = to.getBoundingClientRect();
    to.animate(
      {
        transform: [
          `translate(${start.x - end.x}px, ${start.y - end.y}px)`,
          "translate(0, 0)",
        ],
      },
      { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  }, [picked]);

  // Alone in a form, the pick lives in state, so a form reset must clear it.
  React.useEffect(() => {
    if (root) return;
    const form = group.current?.closest("form");
    if (!form) return;
    const onReset = () =>
      setUncontrolled(
        multiple
          ? (defaultValues ?? NO_PICKS)
          : defaultValue === null
            ? NO_PICKS
            : [defaultValue],
      );
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [root, multiple, defaultValue, defaultValues]);

  if (root?.state === "sent") return null;

  const picks: readonly FeedbackValue[] = root
    ? root.values
    : multiple
      ? (values ?? uncontrolled)
      : value === undefined
        ? uncontrolled
        : value === null
          ? NO_PICKS
          : [value];
  // While sending, choices stay focusable so keyboard focus isn't lost; picks
  // are ignored instead.
  const isDisabled = Boolean(disabled || root?.disabled);
  const isSending = root?.state === "sending";
  const variant = root?.variant ?? "card";

  const select = (next: FeedbackValue) => {
    if (isSending) return;
    if (multiple) {
      const nextPicks = picks.includes(next)
        ? picks.filter((pick) => pick !== next)
        : [...picks, next];
      notify(onValuesChange, nextPicks);
      if (root) root.toggle(next);
      else if (values === undefined) setUncontrolled(nextPicks);
      return;
    }
    notify(onValueChange, next);
    if (!root) {
      if (value === undefined) setUncontrolled([next]);
      return;
    }
    if (root.submitOnPick && arrowed.current) {
      arrowed.current = false;
      root.setValue(next);
      return;
    }
    root.pick(next);
  };

  return (
    <ChoicesContext.Provider
      value={{
        name: name ?? fallbackName,
        form: root && name === undefined ? "" : undefined,
        picks,
        select,
        disabled: isDisabled,
        preset,
        through,
        multiple,
        variant,
        spinning: Boolean(root?.submitOnPick && root.state === "sending"),
        pressable: !isDisabled && !isSending,
        required,
      }}
    >
      <div
        ref={group}
        data-slot={`feedback-${kind}`}
        role={multiple ? "group" : "radiogroup"}
        aria-labelledby={
          root?.parts.has("title") ? root.ids.title : props["aria-labelledby"]
        }
        aria-required={required || undefined}
        aria-disabled={isSending || undefined}
        // Two quick taps on neighbouring choices must not read as a double-tap
        // zoom on touch screens.
        className={cn(
          "touch-manipulation aria-disabled:opacity-60",
          !root && colors,
          layouts[kind][variant],
          className,
        )}
        onPointerDown={(event) => {
          notify(onPointerDown, event);
          pointer.current = true;
        }}
        onKeyDown={(event) => {
          notify(onKeyDown, event);
          pointer.current = false;
          // Inside a Feedback, Enter belongs to the widget, never to a host's
          // form around it.
          if (root && event.key === "Enter") event.preventDefault();
          if (!root?.submitOnPick || multiple) return;
          if (event.key.startsWith("Arrow")) {
            arrowed.current = true;
          } else if (
            (event.key === "Enter" || event.key === " ") &&
            root.value !== null
          ) {
            event.preventDefault();
            root.pick(root.value);
          }
        }}
        {...props}
      >
        {children ??
          preset.map((choice) => (
            <FeedbackChoice key={choice.value} value={choice.value} />
          ))}
      </div>
    </ChoicesContext.Provider>
  );
}

/** A radio group of your own choices, written as `FeedbackChoice` children. */
function FeedbackChoices(props: FeedbackChoicesProps) {
  return <ChoiceGroup preset={[]} {...props} />;
}

/** Five faces, Awful to Great. */
function FeedbackFaces({
  variant = "icon",
  ...props
}: FeedbackChoicesProps & {
  /** `icon` (default) follows the host's icon library; `emoji` uses 😠 🙁 😐 🙂 😄. */
  variant?: "icon" | "emoji";
}) {
  return (
    <ChoiceGroup
      preset={variant === "emoji" ? EMOJI_FACES : ICON_FACES}
      {...props}
    />
  );
}

/** Five stars; every star up to the pick fills. */
function FeedbackStars(props: FeedbackChoicesProps) {
  return <ChoiceGroup preset={STARS} through {...props} />;
}

/** Thumbs up ("Yes") and thumbs down ("No"). */
function FeedbackThumbs(props: FeedbackChoicesProps) {
  return <ChoiceGroup preset={THUMBS} {...props} />;
}

type FeedbackScaleProps = FeedbackChoicesProps & {
  /** Under the 0 end. Gives way to the note once it opens. */
  lowLabel?: React.ReactNode;
  /** Under the 10 end. */
  highLabel?: React.ReactNode;
};

/**
 * 0 to 10, as in "How likely are you to recommend us?". 0–6 are negative,
 * 7–8 neutral and 9–10 positive. Card only: the bar has no room for eleven
 * choices and their labels.
 */
function FeedbackScale({
  lowLabel = "Not likely",
  highLabel = "Very likely",
  ...props
}: FeedbackScaleProps) {
  const root = React.useContext(FeedbackContext);
  const labelsId = React.useId();
  // The note attaches to the scale's outline, so the labels make way for it.
  const showLabels =
    root?.state !== "sent" &&
    !root?.noteOpen &&
    root?.variant !== "inline" &&
    Boolean(lowLabel || highLabel);
  return (
    <>
      <ChoiceGroup
        preset={SCALE}
        aria-describedby={showLabels ? labelsId : undefined}
        {...props}
      />
      {showLabels ? (
        <div
          id={labelsId}
          data-slot="feedback-scale-labels"
          // Sits 6px under the scale, closer than the card's 8px gap, so the
          // labels read as the scale's own.
          className="-mt-0.5 flex justify-between gap-4 text-xs text-muted-foreground"
        >
          <span>{lowLabel}</span>
          <span className="text-end">{highLabel}</span>
        </div>
      ) : null}
    </>
  );
}

type FeedbackOptionsProps = Omit<
  FeedbackChoicesProps,
  "value" | "defaultValue" | "onValueChange"
> &
  (
    | {
        /** Checkboxes, so several options can be picked. Send stays the way to send. */
        multiple?: false;
        value?: FeedbackValue | null;
        defaultValue?: FeedbackValue | null;
        onValueChange?(value: FeedbackValue): void;
      }
    | {
        multiple: true;
        value?: readonly FeedbackValue[];
        defaultValue?: readonly FeedbackValue[];
        onValueChange?(values: FeedbackValue[]): void;
      }
  );

/**
 * A list of reasons, written as `FeedbackOption` children: rows in the card,
 * chips in the bar. One pick by default; `multiple` allows several.
 */
function FeedbackOptions(props: FeedbackOptionsProps) {
  if (props.multiple) {
    const { value, defaultValue, onValueChange, ...rest } = props;
    return (
      <ChoiceGroup
        preset={[]}
        kind="options"
        values={value}
        defaultValues={defaultValue}
        onValuesChange={onValueChange}
        {...rest}
      />
    );
  }
  return <ChoiceGroup preset={[]} kind="options" {...props} />;
}

type FeedbackOptionProps = Omit<React.ComponentProps<"label">, "children"> & {
  value: FeedbackValue;
  /** Sent with the pick. Defaults to the text of `children`. */
  label?: string;
  /** `negative` opens a `when="negative"` note. Defaults to `neutral`. */
  tone?: FeedbackTone;
  /** The note's prompt while this is the only pick. */
  notePlaceholder?: string;
  /** What the option shows. Defaults to `label`. */
  children?: React.ReactNode;
};

function FeedbackOption({
  value,
  label: labelProp,
  tone = "neutral",
  notePlaceholder,
  children,
  className,
  ...props
}: FeedbackOptionProps) {
  const choices = React.useContext(ChoicesContext);
  const label =
    labelProp ?? (typeof children === "string" ? children : String(value));
  const registerChoice = React.useContext(FeedbackContext)?.registerChoice;
  useIsomorphicLayoutEffect(
    () =>
      registerChoice?.({
        choice: { value, label, tone },
        notePrompt: notePlaceholder,
      }),
    [registerChoice, value, label, tone, notePlaceholder],
  );
  if (!choices) {
    throw new Error("FeedbackOption must be used within FeedbackOptions.");
  }
  const checked = choices.picks.includes(value);

  return (
    <label
      data-slot="feedback-option"
      data-checked={checked}
      className={cn(
        "group/choice relative flex cursor-pointer items-center text-start text-[0.8125rem] leading-5 text-foreground/80 select-none [-webkit-tap-highlight-color:transparent] hover:text-foreground has-checked:z-1 has-checked:text-foreground has-disabled:cursor-default has-focus-visible:z-10 has-focus-visible:ring-2 has-focus-visible:ring-(--feedback-focus)",
        layouts.option[choices.variant],
        forcedColors,
        className,
      )}
      {...props}
    >
      <input
        type={choices.multiple ? "checkbox" : "radio"}
        name={choices.name}
        form={choices.form}
        value={value}
        checked={checked}
        disabled={choices.disabled}
        // A required checkbox would demand every box be ticked.
        required={choices.multiple ? undefined : choices.required}
        onChange={() => choices.select(value)}
        className="sr-only"
      />
      <span aria-hidden="true" className={cn(pick, "-inset-px")} />
      {choices.variant === "card" ? (
        <span
          aria-hidden="true"
          className={cn(
            "relative flex size-4 shrink-0 items-center justify-center border border-input bg-card shadow-xs group-has-checked/choice:border-foreground dark:bg-background",
            choices.multiple
              ? "rounded-sm group-has-checked/choice:bg-foreground group-has-checked/choice:text-background dark:group-has-checked/choice:bg-foreground"
              : "rounded-full",
          )}
        >
          {choices.multiple ? (
            <IconPlaceholder
              lucide="CheckIcon"
              tabler="IconCheck"
              hugeicons="Tick02Icon"
              phosphor="CheckIcon"
              remixicon="RiCheckLine"
              aria-hidden="true"
              className="size-3 stroke-3 opacity-0 group-has-checked/choice:opacity-100"
            />
          ) : (
            <span className="size-2 rounded-full bg-foreground opacity-0 group-has-checked/choice:opacity-100 forced-colors:bg-[color:CanvasText]" />
          )}
        </span>
      ) : null}
      <span className="relative min-w-0 [overflow-wrap:anywhere]">
        {children ?? label}
      </span>
    </label>
  );
}

type FeedbackChoiceProps = Omit<React.ComponentProps<"label">, "children"> & {
  value: FeedbackValue;
  /** Read by screen readers. Defaults to the picker's own label for this value. */
  label?: string;
  /** `negative` opens a `when="negative"` note. Defaults to the picker's own tone, or `neutral`. */
  tone?: FeedbackTone;
  /** Any glyph: an emoji, an <img>, or an icon. Defaults to the picker's own. */
  children?: React.ReactNode;
};

// A host's small Button can be 28px tall, so Cancel and Send reach 44px
// through ::after, within the footer's padding.
// The extra px reaches past the host Button's border, which the inset is measured inside.
const footerTarget =
  "relative after:absolute after:inset-x-0 after:-inset-y-[calc(0.5rem+1px)]";

// Words such as "Yes" read at the title's size; only emoji glyphs grow.
const EMOJI = /\p{Extended_Pictographic}/u;

function FeedbackChoice({
  value,
  label: labelProp,
  tone: toneProp,
  children,
  className,
  ...props
}: FeedbackChoiceProps) {
  const choices = React.useContext(ChoicesContext);
  const builtIn = choices?.preset.find((choice) => choice.value === value);
  const label = labelProp ?? builtIn?.label ?? String(value);
  const tone = toneProp ?? builtIn?.tone ?? "neutral";
  const registerChoice = React.useContext(FeedbackContext)?.registerChoice;
  useIsomorphicLayoutEffect(
    () => registerChoice?.({ choice: { value, label, tone } }),
    [registerChoice, value, label, tone],
  );
  if (!choices) {
    throw new Error("FeedbackChoice must be used within a picker part.");
  }
  const checked = choices.picks.includes(value);
  const first = choices.picks[0];
  const filled =
    choices.through &&
    typeof value === "number" &&
    typeof first === "number" &&
    value <= first;
  const glyph =
    children ??
    (checked || filled ? builtIn?.filledGlyph : undefined) ??
    builtIn?.glyph;

  return (
    <label
      data-slot="feedback-choice"
      data-checked={checked}
      data-filled={filled || undefined}
      className={cn(
        "group/choice relative flex cursor-pointer items-center justify-center text-muted-foreground select-none [-webkit-tap-highlight-color:transparent] hover:text-foreground not-has-checked:hover:bg-foreground/5 has-checked:z-1 has-checked:text-foreground has-disabled:cursor-default has-focus-visible:z-10 has-focus-visible:ring-2 has-focus-visible:ring-(--feedback-focus) data-filled:text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75] data-filled:[&>span_svg]:fill-current",
        layouts.choice[choices.variant],
        forcedColors,
        className,
      )}
      {...props}
    >
      <input
        type="radio"
        name={choices.name}
        form={choices.form}
        value={value}
        checked={checked}
        disabled={choices.disabled}
        required={choices.required}
        aria-label={label}
        onChange={() => choices.select(value)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        data-slot="feedback-pick"
        className={cn(pick, layouts.pick[choices.variant])}
      />
      {choices.spinning && checked ? (
        <IconPlaceholder
          lucide="LoaderCircleIcon"
          tabler="IconLoader2"
          hugeicons="Loading03Icon"
          phosphor="SpinnerGapIcon"
          remixicon="RiLoader4Line"
          aria-hidden="true"
          className="relative animate-spin motion-reduce:animate-none"
        />
      ) : (
        <span
          aria-hidden="true"
          // Only the glyph shrinks on press: the card's choices share
          // borders, so scaling the whole choice would pull its edges apart.
          className={cn(
            "pointer-events-none relative flex items-center justify-center transition-transform duration-120 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            choices.pressable && "group-active/choice:scale-90",
            typeof glyph === "string" &&
              (EMOJI.test(glyph)
                ? "text-lg leading-none grayscale group-hover/choice:grayscale-0 group-has-checked/choice:grayscale-0"
                : "font-medium"),
          )}
        >
          {glyph}
        </span>
      )}
    </label>
  );
}

type FeedbackNoteProps = Omit<
  React.ComponentProps<"textarea">,
  "placeholder"
> & {
  /** `picked` (default) opens after any pick, `negative` after a negative choice, `always` from the start. */
  when?: FeedbackNoteWhen;
  /** Send waits for text. */
  required?: boolean;
  /**
   * The prompt. A picked option's own `notePlaceholder` wins while it is the
   * only pick. A function receives every pick, to vary the prompt by score.
   */
  placeholder?:
    string | ((choices: FeedbackChoiceData[]) => string | undefined);
};

function FeedbackNote({
  when = "picked",
  required = false,
  placeholder,
  className,
  onChange,
  ...props
}: FeedbackNoteProps) {
  const context = usePart("note", { when, required });
  if (!context?.noteOpen) return null;
  const prompt =
    context.notePrompt ??
    (typeof placeholder === "function"
      ? placeholder(context.choices)
      : placeholder) ??
    (context.choices.length > 1 ? "Anything else? (optional)" : undefined);

  return (
    <div
      data-slot="feedback-note-field"
      className={cn(
        "flex min-w-0 flex-col",
        enterMotion,
        layouts.noteField[context.variant],
      )}
    >
      <Textarea
        data-slot="feedback-note"
        aria-label="Note"
        aria-required={required || undefined}
        aria-describedby={
          context.state === "error" ? context.ids.error : undefined
        }
        value={context.note}
        placeholder={prompt}
        readOnly={context.state === "sending"}
        disabled={context.disabled}
        onChange={(event) => {
          notify(onChange, event);
          context.setNote(event.target.value);
        }}
        // Typed text takes its own direction, whatever the page's.
        dir="auto"
        // Focus rings appear and leave at once, like the choices' ring: on the
        // card it spans the choices and the note, and a fading ring would leave
        // two on screen as focus moves on. The border and padding are set here
        // because some host Textareas have none.
        className={cn(
          "h-24 min-h-0 resize-none field-sizing-fixed border border-input bg-card px-2.5 py-2 shadow-none transition-none read-only:opacity-60 focus-visible:border-(--feedback-focus) dark:bg-background",
          layouts.note[context.variant],
          className,
        )}
        {...props}
      />
    </div>
  );
}

type FeedbackErrorProps = Omit<React.ComponentProps<"p">, "children"> & {
  /** Replaces "Couldn't send.". A function receives what onSubmit threw. */
  children?: React.ReactNode | ((error: unknown) => React.ReactNode);
};

/** Sits right under the note. Wraps to any length and is never cut off. */
function FeedbackError({ className, children, ...props }: FeedbackErrorProps) {
  const context = usePart("error");
  if (context?.state !== "error") return null;

  return (
    <div
      data-slot="feedback-error"
      className={cn(
        "flex min-w-0 items-start gap-1.5",
        enterMotion,
        layouts.error[context.variant],
      )}
    >
      <IconPlaceholder
        lucide="CircleAlertIcon"
        tabler="IconAlertCircle"
        hugeicons="AlertCircleIcon"
        phosphor="WarningCircleIcon"
        remixicon="RiErrorWarningLine"
        aria-hidden="true"
        className="mt-0.5 size-3.5 shrink-0 text-destructive"
      />
      <p
        id={context.ids.error}
        role="alert"
        className={cn(
          "min-w-0 flex-1 text-[0.8125rem] leading-[1.125rem] text-pretty text-destructive [overflow-wrap:anywhere]",
          className,
        )}
        {...props}
      >
        {typeof children === "function"
          ? children(context.error)
          : (children ?? "Couldn’t send.")}
      </p>
      {context.submitOnPick ? (
        <Button
          type="button"
          variant="link"
          size="xs"
          onClick={() => context.send()}
          className="-my-1 h-auto shrink-0 p-0 text-[0.8125rem] transition-opacity leading-[1.125rem] text-foreground underline after:-inset-x-2 after:-inset-y-3"
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}

function FeedbackFooter({ className, ...props }: React.ComponentProps<"div">) {
  const context = usePart("footer");
  if (
    !context ||
    context.submitOnPick ||
    context.state === "sent" ||
    (context.state === "idle" && !context.noteOpen)
  ) {
    return null;
  }

  return (
    <div
      data-slot="feedback-footer"
      className={cn(
        "flex min-w-0 items-center justify-end gap-2 rounded-b-[inherit]",
        enterMotion,
        layouts.footer[context.variant],
        className,
      )}
      {...props}
    />
  );
}

/**
 * Undoes the pick and closes the note. Nothing is sent, and whatever was typed
 * comes back if a choice is picked again, in case Cancel was a slip.
 */
function FeedbackCancel({
  children = "Cancel",
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useFeedbackContext();
  // Also hidden after a send, wherever it is placed.
  if (context.value === null || context.state === "sent") return null;
  return (
    <Button
      data-slot="feedback-cancel"
      type="button"
      variant="ghost"
      size="sm"
      disabled={context.disabled}
      // A send can't be called back, so Cancel does nothing while sending. It
      // stays clickable so the click doesn't fall through and pull focus out.
      aria-disabled={context.state === "sending" || undefined}
      onClick={(event) => {
        if (context.state === "sending") return;
        notify(onClick, event);
        if (!event.defaultPrevented) context.cancel();
      }}
      className={cn(
        footerTarget,
        "text-muted-foreground transition-[opacity,transform] hover:bg-foreground/5 hover:text-foreground dark:hover:bg-foreground/5 not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground dark:aria-disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    >
      {children}
    </Button>
  );
}

type FeedbackSendProps = React.ComponentProps<typeof Button> & {
  pendingLabel?: React.ReactNode;
  retryLabel?: React.ReactNode;
};

function FeedbackSend({
  children = "Send",
  // Short labels keep Send snug, since it is as wide as its widest label.
  pendingLabel = <span className="sr-only">Sending</span>,
  retryLabel = "Retry",
  className,
  onClick,
  ...props
}: FeedbackSendProps) {
  const context = useFeedbackContext();
  // A sent widget shows only its thank-you, even when Send sits outside the
  // footer.
  if (context.state === "sent") return null;
  const noteMissing = context.noteRequired && context.note.trim() === "";
  const label =
    context.state === "sending"
      ? "pending"
      : context.state === "error"
        ? "retry"
        : "idle";
  // Every label shares one grid cell, so the widest sets the width and the
  // button never resizes between Send, the spinner and Retry.
  const cellClass =
    "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 data-[active=false]:invisible";

  return (
    <Button
      data-slot="feedback-send"
      type="button"
      size="sm"
      disabled={context.value === null || context.disabled || noteMissing}
      // Sending keeps the button focusable, so focus stays on it for Retry.
      aria-disabled={context.state === "sending" || undefined}
      onClick={(event) => {
        if (context.state === "sending") return;
        notify(onClick, event);
        if (!event.defaultPrevented) context.send();
      }}
      className={cn(
        // Only opacity and the press scale ease, so a keyboard focus ring
        // appears at once. No shadow here: it would replace the host button's.
        "grid transition-[opacity,transform] not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-70",
        footerTarget,
        layouts.send[context.variant],
        className,
      )}
      {...props}
    >
      <span data-active={label === "idle"} className={cellClass}>
        {children}
      </span>
      <span data-active={label === "pending"} className={cellClass}>
        <IconPlaceholder
          lucide="LoaderCircleIcon"
          tabler="IconLoader2"
          hugeicons="Loading03Icon"
          phosphor="SpinnerGapIcon"
          remixicon="RiLoader4Line"
          aria-hidden="true"
          // Spins only while shown; a hidden spin would run the whole time
          // the footer is open.
          className={cn(
            "size-3.5 motion-reduce:animate-none",
            label === "pending" && "animate-spin",
          )}
        />
        {pendingLabel}
      </span>
      <span data-active={label === "retry"} className={cellClass}>
        {retryLabel}
      </span>
    </Button>
  );
}

function FeedbackThanks({
  className,
  children = "Thanks for the feedback!",
  ...props
}: React.ComponentProps<"div">) {
  const context = useFeedbackContext();
  const takeThanksFocus = context.takeThanksFocus;
  const node = React.useRef<HTMLDivElement>(null);
  const sent = context.state === "sent";
  React.useEffect(() => {
    if (sent && takeThanksFocus()) node.current?.focus();
  }, [sent, takeThanksFocus]);
  // The empty live region waits in place, so the thank-you arrives as a change
  // that screen readers announce; a region inserted with its text is often
  // missed when focus can't move to it.
  if (!sent) return <div ref={node} role="status" className="sr-only" />;

  return (
    <div
      ref={node}
      data-slot="feedback-thanks"
      role="status"
      tabIndex={-1}
      // This element was the hidden live region a moment ago, so it must not
      // ease between the two: only its entrance runs.
      className={cn(
        "flex items-center text-sm leading-5 font-medium text-balance transition-none outline-none [overflow-wrap:anywhere]",
        enterMotion,
        "slide-in-from-bottom-1 motion-reduce:slide-in-from-bottom-0",
        layouts.thanks[context.variant],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          // Hosts that define --success and --success-foreground get their
          // own pair.
          "flex shrink-0 items-center justify-center rounded-full bg-[var(--success,oklch(0.55_0.14_155))] text-[var(--success-foreground,var(--card))] transition-[scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-[var(--success,oklch(0.77_0.13_155))] forced-colors:text-[color:CanvasText] starting:scale-90 motion-reduce:starting:scale-100",
          layouts.thanksBadge[context.variant],
        )}
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      </span>
      {children}
    </div>
  );
}

export {
  Feedback,
  FeedbackTitle,
  FeedbackDescription,
  FeedbackFaces,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackScale,
  FeedbackChoices,
  FeedbackChoice,
  FeedbackOptions,
  FeedbackOption,
  FeedbackNote,
  FeedbackError,
  FeedbackFooter,
  FeedbackCancel,
  FeedbackSend,
  FeedbackThanks,
  useFeedback,
  type FeedbackProps,
  type FeedbackSubmission,
  type FeedbackChoiceData,
  type FeedbackTone,
  type FeedbackState,
  type FeedbackValue,
  type FeedbackScaleProps,
  type FeedbackOptionsProps,
  type FeedbackOptionProps,
};
