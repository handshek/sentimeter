"use client";

import * as React from "react";

import { Button } from "@workspace/ui/components/button";
import { IconPlaceholder } from "@workspace/ui/components/icon-placeholder";
import { Textarea } from "@workspace/ui/components/textarea";
import { cn } from "@workspace/ui/lib/utils";

type EmojiFeedbackState = "idle" | "picked" | "sending" | "error" | "sent";
type EmojiFeedbackVariant = "card" | "inline";
type EmojiFeedbackNoteWhen = "picked" | "negative" | "always";

type EmojiFeedbackSubmission = {
  /** 1 (worst) to 5 (best). */
  rating: number;
  /** Empty when the person skipped the note. */
  note: string;
};

type EmojiFeedbackContextValue = {
  variant: EmojiFeedbackVariant;
  state: EmojiFeedbackState;
  rating: number | null;
  note: string;
  error: unknown;
  noteOpen: boolean;
  noteRequired: boolean;
  submitOnPick: boolean;
  disabled: boolean;
  ids: { title: string; description: string; error: string };
  parts: ReadonlySet<string>;
  /** Changes the pick without sending, even with submitOnPick. */
  setRating: (rating: number | null) => void;
  /** Picks a face; with submitOnPick this also sends it. */
  pick: (rating: number) => void;
  setNote: (note: string) => void;
  send: () => void;
  /** Undoes the pick; whatever was typed comes back on the next pick. */
  cancel: () => void;
  reset: () => void;
  register: (part: string, config?: NoteConfig) => () => void;
  /** True once, after a send that began with focus in the widget. */
  takeThanksFocus: () => boolean;
};

type NoteConfig = { when: EmojiFeedbackNoteWhen; required: boolean };

const EmojiFeedbackContext =
  React.createContext<EmojiFeedbackContextValue | null>(null);

function useEmojiFeedbackContext() {
  const context = React.useContext(EmojiFeedbackContext);
  if (!context) {
    throw new Error("EmojiFeedback parts must be used within <EmojiFeedback>.");
  }
  return context;
}

/** Reads the widget from any child, for parts you write yourself. */
function useEmojiFeedback() {
  const context = React.useContext(EmojiFeedbackContext);
  if (!context) {
    throw new Error("useEmojiFeedback must be used within <EmojiFeedback>.");
  }
  const { variant, state, rating, note, error, noteOpen } = context;
  const { setRating, setNote, send, cancel, reset } = context;
  return {
    variant,
    state,
    rating,
    note,
    error,
    noteOpen,
    setRating,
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
    console.error("EmojiFeedback: a handler threw", error);
  }
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function usePart(part: string, config?: NoteConfig) {
  const context = React.useContext(EmojiFeedbackContext);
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

const FACES = [
  {
    value: 1,
    label: "Awful",
    emoji: "😠",
    icon: (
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
    label: "Bad",
    emoji: "🙁",
    icon: (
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
    label: "Okay",
    emoji: "😐",
    icon: (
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
    label: "Good",
    emoji: "🙂",
    icon: (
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
    label: "Great",
    emoji: "😄",
    icon: (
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

// A steep ease-out shows most of an entrance in its first frames. Reduced
// motion keeps the fade and drops any movement. Focus landing mid-fade ends
// the fade, so a focus ring never shows faded.
const enterMotion =
  "animate-in fade-in-0 duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] has-focus-visible:animate-none";

type EmojiFeedbackProps = Omit<
  React.ComponentProps<"div">,
  "onSubmit" | "defaultValue"
> & {
  /** `card` (default) is a stacked card; `inline` is a one-line bar. */
  variant?: EmojiFeedbackVariant;
  /** Saves the feedback. Throw or reject to show the error and Retry. */
  onSubmit?: (feedback: EmojiFeedbackSubmission) => void | Promise<void>;
  /** Sends as soon as a face is picked, with no note or footer. */
  submitOnPick?: boolean;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  disabled?: boolean;
};

function EmojiFeedback({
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
}: EmojiFeedbackProps) {
  const id = React.useId();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  // Each send gets a number; a reset bumps it so a late reply is ignored.
  const request = React.useRef(0);
  const thanksFocus = React.useRef(false);
  const [uncontrolledRating, setUncontrolledRating] = React.useState<
    number | null
  >(defaultValue);
  const rating = value !== undefined ? value : uncontrolledRating;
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

  const setRating = React.useCallback(
    (next: number | null) => {
      if (value === undefined) setUncontrolledRating(next);
      notify(onValueChange, next);
    },
    [value, onValueChange],
  );

  const noteOpen =
    !submitOnPick &&
    noteConfig !== null &&
    status !== "sent" &&
    (noteConfig.when === "always" ||
      (rating !== null &&
        (noteConfig.when === "picked" ||
          (noteConfig.when === "negative" && rating <= 2))));

  const deliver = React.useCallback(
    async (submission: EmojiFeedbackSubmission) => {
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
            "[EmojiFeedback] No onSubmit, so nothing was saved. Pass onSubmit={(feedback) => …} to store",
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
    if (rating === null) return;
    // A note the person can no longer see is never sent.
    const visibleNote = noteOpen ? note.trim() : "";
    void deliver({ rating, note: visibleNote });
  }, [deliver, rating, note, noteOpen]);

  const pick = React.useCallback(
    (next: number) => {
      setRating(next);
      if (submitOnPick) void deliver({ rating: next, note: "" });
    },
    [setRating, submitOnPick, deliver],
  );

  // Cancel removes the button that had focus, so focus returns to the faces.
  const focusFaces = React.useRef(false);
  const cancel = React.useCallback(() => {
    if (sending.current || status === "sent") return;
    focusFaces.current = true;
    setRating(null);
    setError(null);
    setStatus("open");
  }, [setRating, status]);

  const reset = React.useCallback(() => {
    request.current += 1;
    sending.current = false;
    setRating(null);
    setNote("");
    setError(null);
    setStatus("open");
  }, [setRating]);

  const state: EmojiFeedbackState =
    status === "open" ? (rating === null ? "idle" : "picked") : status;

  React.useEffect(() => {
    if (state !== "idle" || !focusFaces.current) return;
    focusFaces.current = false;
    rootRef.current
      ?.querySelector<HTMLInputElement>('input[type="radio"]:not(:disabled)')
      ?.focus();
  }, [state]);
  const expanded =
    noteOpen ||
    (!submitOnPick && rating !== null && status !== "sent") ||
    status === "error";

  const context = React.useMemo<EmojiFeedbackContextValue>(
    () => ({
      variant,
      state,
      rating,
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
      setRating,
      pick,
      setNote,
      send,
      cancel,
      reset,
      register,
      takeThanksFocus: () => {
        const take = thanksFocus.current;
        thanksFocus.current = false;
        return take;
      },
    }),
    [
      variant,
      state,
      rating,
      note,
      error,
      noteOpen,
      noteConfig,
      submitOnPick,
      disabled,
      id,
      parts,
      setRating,
      pick,
      send,
      cancel,
      reset,
      register,
    ],
  );

  return (
    <EmojiFeedbackContext.Provider value={context}>
      <div
        data-slot="emoji-feedback"
        data-variant={variant}
        data-state={state}
        data-note={noteOpen ? "open" : "closed"}
        data-expanded={expanded}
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
        // Both variants inset controls 8px from the sides and text 16px. The
        // card's 12px bottom matches the title's visible top, which its line
        // height pushes about 5px below the 8px padding. The inline bar's radius
        // is at least half its one-line height, so it is still a pill, but not
        // rounded-full, so a title that wraps to several lines clears the curve.
        className={cn(
          "group/emoji-feedback relative flex w-full bg-card text-sm text-card-foreground ring-1 ring-foreground/8",
          variant === "card" &&
            "max-w-80 flex-col gap-2 rounded-xl px-2 pt-2 pb-3 shadow-xs data-[state=sent]:justify-center",
          variant === "inline" &&
            "w-fit max-w-sm flex-row flex-wrap items-center gap-x-3 rounded-4xl shadow-sm shadow-black/5 dark:shadow-black/40 data-[expanded=true]:grid data-[expanded=true]:min-w-72 data-[expanded=true]:grid-cols-[minmax(0,1fr)_auto] data-[expanded=true]:rounded-xl",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </EmojiFeedbackContext.Provider>
  );
}

function EmojiFeedbackTitle({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const context = usePart("title");
  if (context?.state === "sent") return null;
  return (
    <p
      data-slot="emoji-feedback-title"
      id={context?.ids.title}
      className={cn(
        "text-sm leading-5 font-medium text-balance [overflow-wrap:anywhere]",
        context?.variant === "inline" ? "min-w-0 flex-1 py-2 ps-4" : "px-2",
        className,
      )}
      {...props}
    />
  );
}

/** Card only: the inline bar stays one compact line. */
function EmojiFeedbackDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const context = usePart("description");
  if (context?.state === "sent" || context?.variant === "inline") return null;
  return (
    <p
      data-slot="emoji-feedback-description"
      id={context?.ids.description}
      className={cn(
        "-mt-0.5 px-2 text-[0.8125rem] leading-[1.125rem] text-pretty text-muted-foreground [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    />
  );
}

type FacesContextValue = {
  name: string;
  value: number | null;
  select: (value: number) => void;
  disabled: boolean;
  variant: "icon" | "emoji";
  inline: boolean;
  spinning: boolean;
  /** False while disabled or sending, when a press does nothing. */
  pressable: boolean;
  required?: boolean;
};

const FacesContext = React.createContext<FacesContextValue | null>(null);

type EmojiFeedbackFacesProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  /** `icon` (default) follows the host's icon library; `emoji` uses 😠 🙁 😐 🙂 😄. */
  variant?: "icon" | "emoji";
  /** Form field name. Each face submits its value, "1" to "5". */
  name?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number) => void;
  required?: boolean;
  disabled?: boolean;
};

function EmojiFeedbackFaces({
  variant = "icon",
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
}: EmojiFeedbackFacesProps) {
  const root = usePart("faces");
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

  const current = root?.rating ?? (value !== undefined ? value : uncontrolled);
  // While sending, faces stay focusable so keyboard focus isn't lost; picks
  // are ignored instead.
  const isDisabled = Boolean(disabled || root?.disabled);
  const isSending = root?.state === "sending";
  const inline = root?.variant === "inline";

  const select = (next: number) => {
    if (isSending) return;
    notify(onValueChange, next);
    if (!root) {
      if (value === undefined) setUncontrolled(next);
      return;
    }
    if (root.submitOnPick && arrowed.current) {
      arrowed.current = false;
      root.setRating(next);
      return;
    }
    root.pick(next);
  };

  return (
    <FacesContext.Provider
      value={{
        name: name ?? fallbackName,
        value: current,
        select,
        disabled: isDisabled,
        variant,
        inline,
        spinning: Boolean(root?.submitOnPick && root.state === "sending"),
        pressable: !isDisabled && !isSending,
        required,
      }}
    >
      <div
        ref={group}
        data-slot="emoji-feedback-faces"
        role="radiogroup"
        aria-labelledby={
          root?.parts.has("title") ? root.ids.title : props["aria-labelledby"]
        }
        aria-required={required || undefined}
        aria-disabled={isSending || undefined}
        // Two quick taps on neighbouring faces must not read as a double-tap
        // zoom on touch screens.
        className={cn(
          "touch-manipulation aria-disabled:opacity-60",
          inline
            ? "flex items-center gap-0.5 py-2 pe-2"
            : "grid auto-cols-fr grid-flow-col rounded-lg border border-input bg-card dark:bg-background group-data-[note=open]/emoji-feedback:rounded-b-none group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:border-ring group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:border-b-input group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:ring-3 group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:ring-ring/50 group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:[clip-path:inset(-3px_-3px_0_-3px)]",
          className,
        )}
        onKeyDown={(event) => {
          notify(onKeyDown, event);
          if (!root?.submitOnPick) return;
          if (event.key.startsWith("Arrow")) {
            arrowed.current = true;
          } else if (
            (event.key === "Enter" || event.key === " ") &&
            root.rating !== null
          ) {
            event.preventDefault();
            root.pick(root.rating);
          }
        }}
        {...props}
      >
        {children ??
          FACES.map((face) => (
            <EmojiFeedbackFace
              key={face.value}
              value={face.value}
              label={face.label}
            />
          ))}
      </div>
    </FacesContext.Provider>
  );
}

type EmojiFeedbackFaceProps = Omit<
  React.ComponentProps<"label">,
  "children"
> & {
  value: number;
  /** Read by screen readers. */
  label: string;
  /** Any glyph: an emoji, an <img>, or an icon. Defaults to the built-in face. */
  children?: React.ReactNode;
};

function EmojiFeedbackFace({
  value,
  label,
  children,
  className,
  ...props
}: EmojiFeedbackFaceProps) {
  const faces = React.useContext(FacesContext);
  if (!faces) {
    throw new Error(
      "EmojiFeedbackFace must be used within <EmojiFeedbackFaces>.",
    );
  }
  const checked = faces.value === value;
  const builtIn = FACES.find((face) => face.value === value);
  const glyph =
    children ?? (faces.variant === "emoji" ? builtIn?.emoji : builtIn?.icon);

  return (
    <label
      data-slot="emoji-feedback-face"
      data-checked={checked}
      className={cn(
        "group/face relative flex cursor-pointer items-center justify-center text-muted-foreground select-none [-webkit-tap-highlight-color:transparent] hover:text-foreground not-has-checked:hover:bg-foreground/5 has-checked:bg-foreground/10 has-checked:text-foreground has-disabled:cursor-default has-focus-visible:z-10 has-focus-visible:ring-2 has-focus-visible:ring-ring [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
        faces.inline
          ? "size-8 rounded-full after:absolute after:-inset-1.5 after:rounded-full [&_svg]:size-4"
          : "h-11 border-s border-border first:rounded-s-[inherit] first:border-s-0 last:rounded-e-[inherit] has-focus-visible:ring-inset [&_svg]:size-5",
        className,
      )}
      {...props}
    >
      <input
        type="radio"
        name={faces.name}
        value={value}
        checked={checked}
        disabled={faces.disabled}
        required={faces.required}
        aria-label={label}
        onChange={() => faces.select(value)}
        className="sr-only"
      />
      {faces.spinning && checked ? (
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
          // Only the glyph shrinks on press: the card's faces share borders,
          // so scaling the whole face would pull its edges apart.
          className={cn(
            "pointer-events-none flex items-center justify-center transition-transform duration-120 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            faces.pressable && "group-active/face:scale-90",
            typeof glyph === "string" &&
              "leading-none grayscale group-hover/face:grayscale-0 group-has-checked/face:grayscale-0",
            typeof glyph === "string" &&
              (faces.inline ? "text-lg" : "text-2xl"),
          )}
        >
          {glyph}
        </span>
      )}
    </label>
  );
}

type EmojiFeedbackNoteProps = React.ComponentProps<"textarea"> & {
  /** `picked` (default) opens after any pick, `negative` after 1 or 2, `always` from the start. */
  when?: EmojiFeedbackNoteWhen;
  /** Send waits for text. */
  required?: boolean;
};

function EmojiFeedbackNote({
  when = "picked",
  required = false,
  className,
  onChange,
  ...props
}: EmojiFeedbackNoteProps) {
  const context = usePart("note", { when, required });
  if (!context?.noteOpen) return null;
  const inline = context.variant === "inline";

  return (
    <div
      data-slot="emoji-feedback-note-field"
      className={cn(
        "flex min-w-0 flex-col",
        enterMotion,
        inline ? "col-span-2 w-0 min-w-full px-2 pb-2.5" : "-mt-2",
      )}
    >
      <Textarea
        data-slot="emoji-feedback-note"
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
        // Focus rings appear and leave at once, like the faces' ring: on the
        // card it spans the faces and the note, and a fading ring would leave
        // two on screen as focus moves on.
        className={cn(
          "h-24 min-h-0 resize-none field-sizing-fixed bg-card shadow-none transition-none read-only:opacity-60 dark:bg-background",
          inline
            ? "rounded-lg"
            : "rounded-t-none border-t-0 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:[clip-path:inset(0_-3px_-3px_-3px)]",
          className,
        )}
        {...props}
      />
    </div>
  );
}

type EmojiFeedbackErrorProps = Omit<React.ComponentProps<"p">, "children"> & {
  /** Replaces "Couldn't send.". A function receives what onSubmit threw. */
  children?: React.ReactNode | ((error: unknown) => React.ReactNode);
};

/** Sits right under the note. Wraps to any length and is never cut off. */
function EmojiFeedbackError({
  className,
  children,
  ...props
}: EmojiFeedbackErrorProps) {
  const context = usePart("error");
  if (context?.state !== "error") return null;
  const inline = context.variant === "inline";

  return (
    <div
      data-slot="emoji-feedback-error"
      className={cn(
        "flex min-w-0 items-start gap-1.5",
        enterMotion,
        inline ? "col-span-2 w-0 min-w-full px-4 pb-2.5" : "px-2",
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

function EmojiFeedbackFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const context = usePart("footer");
  if (
    !context ||
    context.submitOnPick ||
    context.state === "sent" ||
    (context.state === "idle" && !context.noteOpen)
  ) {
    return null;
  }
  const inline = context.variant === "inline";

  return (
    <div
      data-slot="emoji-feedback-footer"
      className={cn(
        "flex min-w-0 items-center justify-end gap-2 rounded-b-[inherit]",
        enterMotion,
        inline
          ? "col-span-2 w-0 min-w-full border-t bg-muted/50 px-2.5 py-2.5"
          : "-mx-2 mt-0.5 -mb-3 bg-muted/60 px-2.5 py-2.5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Undoes the pick and closes the note. Nothing is sent, and whatever was typed
 * comes back if a face is picked again, in case Cancel was a slip.
 */
function EmojiFeedbackCancel({
  children = "Cancel",
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useEmojiFeedbackContext();
  // Also hidden after a send, wherever it is placed.
  if (context.rating === null || context.state === "sent") return null;
  return (
    <Button
      data-slot="emoji-feedback-cancel"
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

type EmojiFeedbackSendProps = React.ComponentProps<typeof Button> & {
  pendingLabel?: React.ReactNode;
  retryLabel?: React.ReactNode;
};

function EmojiFeedbackSend({
  children = "Send",
  // Short labels keep Send snug, since it is as wide as its widest label.
  pendingLabel = <span className="sr-only">Sending</span>,
  retryLabel = "Retry",
  className,
  onClick,
  ...props
}: EmojiFeedbackSendProps) {
  const context = useEmojiFeedbackContext();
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
      data-slot="emoji-feedback-send"
      type="button"
      size="sm"
      disabled={context.rating === null || context.disabled || noteMissing}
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
        context.variant === "card" && "px-3.5",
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

function EmojiFeedbackThanks({
  className,
  children = "Thanks for the feedback!",
  ...props
}: React.ComponentProps<"div">) {
  const context = useEmojiFeedbackContext();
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
  const inline = context.variant === "inline";

  return (
    <div
      ref={node}
      data-slot="emoji-feedback-thanks"
      role="status"
      tabIndex={-1}
      className={cn(
        "flex items-center text-sm leading-5 font-medium text-balance outline-none [overflow-wrap:anywhere]",
        enterMotion,
        "slide-in-from-bottom-1 motion-reduce:slide-in-from-bottom-0",
        inline
          ? "gap-2.5 py-2.5 ps-3 pe-4.5"
          : "flex-col justify-center gap-2 py-4 text-center",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          // Hosts that define --success get their own green.
          "flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--success,oklch(0.55_0.14_155))_14%,transparent)] text-[var(--success,oklch(0.55_0.14_155))] dark:text-[var(--success,oklch(0.77_0.13_155))]",
          inline ? "size-6 [&_svg]:size-3.5" : "size-8 [&_svg]:size-4",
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
  EmojiFeedback,
  EmojiFeedbackTitle,
  EmojiFeedbackDescription,
  EmojiFeedbackFaces,
  EmojiFeedbackFace,
  EmojiFeedbackNote,
  EmojiFeedbackError,
  EmojiFeedbackFooter,
  EmojiFeedbackCancel,
  EmojiFeedbackSend,
  EmojiFeedbackThanks,
  useEmojiFeedback,
  type EmojiFeedbackProps,
  type EmojiFeedbackSubmission,
  type EmojiFeedbackState,
};
