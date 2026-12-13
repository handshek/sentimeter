"use client";

import * as React from "react";

import { Button } from "@workspace/ui/components/button";
import { IconPlaceholder } from "@workspace/ui/components/icon-placeholder";
import { Textarea } from "@workspace/ui/components/textarea";
import { cn } from "@workspace/ui/lib/utils";

type FeedbackState = "idle" | "picked" | "sending" | "error" | "sent";
type FeedbackVariant = "card" | "inline";
type FeedbackNoteWhen = "picked" | "negative" | "always";

type FeedbackTone = "negative" | "neutral" | "positive";

/** One answer a picker offers. `tone` decides whether a `negative` note opens. */
type FeedbackChoiceData = {
  value: number;
  label: string;
  tone: FeedbackTone;
};

type FeedbackSubmission = FeedbackChoiceData & {
  /** Empty when the person skipped the note. */
  note: string;
};

type FeedbackContextValue = {
  variant: FeedbackVariant;
  state: FeedbackState;
  /** The picked choice's value, or null before a pick. */
  value: number | null;
  /** The picked choice, or null before a pick. */
  choice: FeedbackChoiceData | null;
  note: string;
  error: unknown;
  noteOpen: boolean;
  noteRequired: boolean;
  submitOnPick: boolean;
  disabled: boolean;
  ids: { title: string; description: string; error: string };
  parts: ReadonlySet<string>;
  /** Changes the pick without sending, even with submitOnPick. */
  setValue: (value: number | null) => void;
  /** Picks a choice; with submitOnPick this also sends it. */
  pick: (value: number) => void;
  setNote: (note: string) => void;
  send: () => void;
  /** Undoes the pick; whatever was typed comes back on the next pick. */
  cancel: () => void;
  reset: () => void;
  register: (part: string, config?: NoteConfig) => () => void;
  registerChoice: (choice: FeedbackChoiceData) => () => void;
  /** True once, after a send that began with focus in the widget. */
  takeThanksFocus: () => boolean;
};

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
  const { variant, state, value, choice, note, error, noteOpen } = context;
  const { noteRequired, setValue, setNote, send, cancel, reset } = context;
  return {
    variant,
    state,
    value,
    choice,
    note,
    error,
    noteOpen,
    /** True while an open note must have text before Send. */
    noteRequired,
    setValue,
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

type Preset = readonly (FeedbackChoiceData & { glyph: React.ReactNode })[];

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

const STARS: Preset = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: value === 1 ? "1 star" : `${value} stars`,
  tone: value <= 2 ? "negative" : value === 3 ? "neutral" : "positive",
  glyph: STAR,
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
  },
];

// A steep ease-out shows most of an entrance in its first frames. Reduced
// motion keeps the fade and drops any movement. Focus landing mid-fade ends
// the fade, so a focus ring never shows faded.
const enterMotion =
  "animate-in fade-in-0 duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] has-focus-visible:animate-none";

// Every class that differs between the card and the inline bar sits here, side
// by side, so a change to one layout is made next to the other.
const layouts = {
  // The card starts text and controls on one edge, 12px in. The bar insets
  // controls 8px and text 16px, so the title clears the pill's round end. The
  // card's 12px sides and bottom match the title's visible top,
  // which its line height pushes about 5px below the 8px padding. On one line
  // the bar is a pill; once its choices wrap under the title, or the note
  // opens, it takes the card's corners.
  root: {
    card: "max-w-84 flex-col gap-2 rounded-xl px-3 pt-2 pb-3 shadow-xs data-[state=sent]:justify-center",
    inline:
      "w-fit flex-row flex-wrap items-center rounded-4xl py-2 shadow-sm shadow-black/5 dark:shadow-black/40 data-[expanded=true]:rounded-xl data-[expanded=true]:pb-0 data-[wrapped=true]:rounded-xl",
  },
  title: { card: "", inline: "min-w-0 grow py-0.5 ps-4 pe-1" },
  choices: {
    card: "grid auto-cols-fr grid-flow-col rounded-lg border border-input bg-card dark:bg-background group-data-[note=open]/feedback:rounded-b-none group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-ring group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-b-input group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-3 group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-ring/50 group-has-[[data-slot=feedback-note]:focus-visible]/feedback:[clip-path:inset(-3px_-3px_0_-3px)]",
    inline: "flex items-center gap-0.5 px-2",
  },
  // The card's 40px choice and the bar's 32px circle both reach 44px through
  // ::after.
  choice: {
    card: "h-10 border-s border-border after:absolute after:inset-x-0 after:-top-1 after:bottom-0 first:rounded-s-[inherit] first:border-s-0 last:rounded-e-[inherit] has-focus-visible:ring-inset",
    inline:
      "size-8 rounded-full after:absolute after:-inset-1.5 after:rounded-full",
  },
  noteField: { card: "-mt-2", inline: "w-0 min-w-full pt-2 pb-2.5" },
  note: {
    card: "rounded-t-none border-t-0 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:[clip-path:inset(0_-3px_-3px_-3px)]",
    inline: "mx-2 w-auto rounded-lg",
  },
  error: {
    card: "",
    inline: "w-0 min-w-full pb-2.5 [&>:first-child]:ms-4 [&>:last-child]:me-4",
  },
  footer: {
    card: "-mx-3 mt-0.5 -mb-3 bg-muted/60 px-3 py-2.5",
    inline:
      "w-0 min-w-full border-t bg-muted/50 py-2.5 [&>:first-child]:ms-2.5 [&>:last-child]:me-2.5",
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
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  disabled?: boolean;
};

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
  const [uncontrolledValue, setUncontrolledValue] = React.useState<
    number | null
  >(defaultValue);
  const picked = value !== undefined ? value : uncontrolledValue;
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
  const [choices, setChoices] = React.useState<
    ReadonlyMap<number, FeedbackChoiceData>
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

  const registerChoice = React.useCallback((choice: FeedbackChoiceData) => {
    setChoices((current) => new Map(current).set(choice.value, choice));
    return () => {
      setChoices((current) => {
        if (current.get(choice.value) !== choice) return current;
        const next = new Map(current);
        next.delete(choice.value);
        return next;
      });
    };
  }, []);

  const choiceFor = React.useCallback(
    (next: number): FeedbackChoiceData =>
      choices.get(next) ?? {
        value: next,
        label: String(next),
        tone: "neutral",
      },
    [choices],
  );
  const choice = picked === null ? null : choiceFor(picked);

  const setValue = React.useCallback(
    (next: number | null) => {
      if (value === undefined) setUncontrolledValue(next);
      notify(onValueChange, next);
    },
    [value, onValueChange],
  );

  const noteOpen =
    !submitOnPick &&
    noteConfig !== null &&
    status !== "sent" &&
    (noteConfig.when === "always" ||
      (choice !== null &&
        (noteConfig.when === "picked" ||
          (noteConfig.when === "negative" && choice.tone === "negative"))));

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
    void deliver({ ...choice, note: visibleNote });
  }, [deliver, choice, note, noteOpen]);

  const pick = React.useCallback(
    (next: number) => {
      setValue(next);
      if (submitOnPick) void deliver({ ...choiceFor(next), note: "" });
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
      ?.querySelector<HTMLInputElement>('input[type="radio"]:not(:disabled)')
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
        '[data-slot="feedback-choices"]',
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
      choice,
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
      pick,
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
      choice,
      note,
      error,
      noteOpen,
      noteConfig,
      submitOnPick,
      disabled,
      id,
      parts,
      setValue,
      pick,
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
        aria-labelledby={parts.has("title") ? context.ids.title : undefined}
        aria-describedby={
          variant === "card" && parts.has("description")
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
          "group/feedback relative flex w-full bg-card text-sm text-card-foreground ring-1 ring-foreground/8",
          layouts.root[variant],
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
        "text-sm leading-5 font-medium text-balance break-words",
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
      // -mt-2 cancels the card's gap: line height alone leaves about 9px
      // under the title, less than the 12px down to the choices, so the
      // two read as one header.
      className={cn(
        "-mt-2 text-[0.8125rem] leading-[1.125rem] text-pretty text-muted-foreground [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    />
  );
}

type ChoicesContextValue = {
  name: string;
  value: number | null;
  select: (value: number) => void;
  disabled: boolean;
  preset: Preset;
  /** Stars mark every choice up to the pick, not just the pick. */
  through: boolean;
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
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number) => void;
  required?: boolean;
  disabled?: boolean;
};

function ChoiceGroup({
  preset,
  through = false,
  name,
  value,
  defaultValue = null,
  onValueChange,
  required,
  disabled,
  className,
  children,
  onKeyDown,
  ...props
}: FeedbackChoicesProps & { preset: Preset; through?: boolean }) {
  const root = usePart("choices");
  const fallbackName = React.useId();
  const [uncontrolled, setUncontrolled] = React.useState<number | null>(
    defaultValue,
  );
  // Arrow keys move and check a native radio. With submitOnPick that must not
  // send, so an arrow only moves the pick and Enter or Space sends it.
  const arrowed = React.useRef(false);
  const group = React.useRef<HTMLDivElement>(null);

  // Alone in a form, the pick lives in state, so a form reset must clear it.
  React.useEffect(() => {
    if (root) return;
    const form = group.current?.closest("form");
    if (!form) return;
    const onReset = () => setUncontrolled(defaultValue);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [root, defaultValue]);

  if (root?.state === "sent") return null;

  const current = root?.value ?? (value !== undefined ? value : uncontrolled);
  // While sending, choices stay focusable so keyboard focus isn't lost; picks
  // are ignored instead.
  const isDisabled = Boolean(disabled || root?.disabled);
  const isSending = root?.state === "sending";
  const variant = root?.variant ?? "card";

  const select = (next: number) => {
    if (isSending) return;
    notify(onValueChange, next);
    if (!root) {
      if (value === undefined) setUncontrolled(next);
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
        value: current,
        select,
        disabled: isDisabled,
        preset,
        through,
        variant,
        spinning: Boolean(root?.submitOnPick && root.state === "sending"),
        pressable: !isDisabled && !isSending,
        required,
      }}
    >
      <div
        ref={group}
        data-slot="feedback-choices"
        role="radiogroup"
        aria-labelledby={
          root?.parts.has("title") ? root.ids.title : props["aria-labelledby"]
        }
        aria-required={required || undefined}
        aria-disabled={isSending || undefined}
        // Two quick taps on neighbouring choices must not read as a double-tap
        // zoom on touch screens.
        className={cn(
          "touch-manipulation aria-disabled:opacity-60",
          layouts.choices[variant],
          className,
        )}
        onKeyDown={(event) => {
          notify(onKeyDown, event);
          if (!root?.submitOnPick) return;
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

type FeedbackChoiceProps = Omit<React.ComponentProps<"label">, "children"> & {
  value: number;
  /** Read by screen readers. Defaults to the picker's own label for this value. */
  label?: string;
  /** `negative` opens a `when="negative"` note. Defaults to the picker's own tone, or `neutral`. */
  tone?: FeedbackTone;
  /** Any glyph: an emoji, an <img>, or an icon. Defaults to the picker's own. */
  children?: React.ReactNode;
};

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
    () => registerChoice?.({ value, label, tone }),
    [registerChoice, value, label, tone],
  );
  if (!choices) {
    throw new Error("FeedbackChoice must be used within a picker part.");
  }
  const checked = choices.value === value;
  const filled =
    choices.through && choices.value !== null && value <= choices.value;
  const glyph = children ?? builtIn?.glyph;

  return (
    <label
      data-slot="feedback-choice"
      data-checked={checked}
      data-filled={filled || undefined}
      className={cn(
        "group/choice relative flex cursor-pointer items-center justify-center text-muted-foreground select-none [-webkit-tap-highlight-color:transparent] hover:text-foreground not-has-checked:hover:bg-foreground/5 has-checked:bg-foreground/10 has-checked:text-foreground has-disabled:cursor-default has-focus-visible:z-10 has-focus-visible:ring-2 has-focus-visible:ring-ring data-filled:text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75] data-filled:[&_svg]:fill-current",
        layouts.choice[choices.variant],
        className,
      )}
      {...props}
    >
      <input
        type="radio"
        name={choices.name}
        value={value}
        checked={checked}
        disabled={choices.disabled}
        required={choices.required}
        aria-label={label}
        onChange={() => choices.select(value)}
        className="sr-only"
      />
      {choices.spinning && checked ? (
        <IconPlaceholder
          lucide="LoaderCircleIcon"
          tabler="IconLoader2"
          hugeicons="Loading03Icon"
          phosphor="SpinnerGapIcon"
          remixicon="RiLoader4Line"
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      ) : (
        <span
          aria-hidden="true"
          // Only the glyph shrinks on press: the card's choices share
          // borders, so scaling the whole choice would pull its edges apart.
          className={cn(
            "pointer-events-none flex items-center justify-center transition-transform duration-120 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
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

type FeedbackNoteProps = React.ComponentProps<"textarea"> & {
  /** `picked` (default) opens after any pick, `negative` after a negative choice, `always` from the start. */
  when?: FeedbackNoteWhen;
  /** Send waits for text. */
  required?: boolean;
};

function FeedbackNote({
  when = "picked",
  required = false,
  className,
  onChange,
  ...props
}: FeedbackNoteProps) {
  const context = usePart("note", { when, required });
  if (!context?.noteOpen) return null;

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
        readOnly={context.state === "sending"}
        disabled={context.disabled}
        onChange={(event) => {
          notify(onChange, event);
          context.setNote(event.target.value);
        }}
        // Focus rings appear and leave at once, like the choices' ring: on the
        // card it spans the choices and the note, and a fading ring would leave
        // two on screen as focus moves on.
        className={cn(
          "h-24 min-h-0 resize-none field-sizing-fixed bg-card shadow-none transition-none read-only:opacity-60 dark:bg-background",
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
        "text-muted-foreground transition-[opacity,transform] hover:text-foreground not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground dark:aria-disabled:hover:bg-transparent",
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
        // appears at once.
        "grid shadow-xs transition-[opacity,transform] not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-70",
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
      className={cn(
        "flex items-center text-sm leading-5 font-medium text-balance outline-none [overflow-wrap:anywhere]",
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
          // Hosts that define --success get their own green.
          "flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--success,oklch(0.55_0.14_155))_14%,transparent)] text-[var(--success,oklch(0.55_0.14_155))] dark:text-[var(--success,oklch(0.77_0.13_155))]",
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
  FeedbackChoices,
  FeedbackChoice,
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
};
