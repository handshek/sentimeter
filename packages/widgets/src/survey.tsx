"use client";

import * as React from "react";

import { Button, buttonVariants } from "@workspace/ui/components/button";
import { IconPlaceholder } from "@workspace/ui/components/icon-placeholder";
import { cn } from "@workspace/ui/lib/utils";

import {
  Feedback,
  useFeedback,
  type FeedbackProps,
  type FeedbackSubmission,
} from "./feedback";

/** One step's answer, or null when the person skipped it. */
type SurveyAnswer = FeedbackSubmission | null;

type SurveyStatus = "open" | "sending" | "error" | "sent";

// The progress line's fill duration (duration-180), then a beat at full.
const FILL_MS = 180;
const FULL_HOLD_MS = 120;

/** What a step holds right now, read from its picker and note. */
type StepSnapshot = {
  choice: ReturnType<typeof useFeedback>["choice"];
  choices: ReturnType<typeof useFeedback>["choices"];
  note: string;
  noteOpen: boolean;
  noteRequired: boolean;
  optional: boolean;
};

type SurveyContextValue = {
  /** The shown step, counted from 0. */
  index: number;
  /** True while SurveyIntro shows, before the first step. */
  intro: boolean;
  count: number;
  status: SurveyStatus;
  error: unknown;
  /** True once the person has moved between steps, so steps fade in. */
  moved: boolean;
  /** The shown step can be left with Next or Finish. */
  ready: boolean;
  report: (index: number, snapshot: StepSnapshot) => void;
  next: () => void;
  back: () => void;
  start: () => void;
  dismiss: () => void;
  takeThanksFocus: () => boolean;
};

const SurveyContext = React.createContext<SurveyContextValue | null>(null);
const StepIndexContext = React.createContext<number | null>(null);

function useSurveyContext(part: string) {
  const context = React.useContext(SurveyContext);
  if (!context) throw new Error(`${part} must be used within <Survey>.`);
  return context;
}

// Host handlers run through this, so one that throws is logged and the survey
// keeps working.
function notify<Args extends unknown[]>(
  callback: ((...args: Args) => unknown) | undefined,
  ...args: Args
) {
  try {
    callback?.(...args);
  } catch (error) {
    console.error("Survey: a handler threw", error);
  }
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

// The same entrance as the feedback card's note: a short fade, no movement.
const enterMotion =
  "animate-in fade-in-0 duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] has-focus-visible:animate-none";

function sameChoice(a: StepSnapshot["choice"], b: StepSnapshot["choice"]) {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a) as (keyof typeof a)[];
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.is(a[key], b[key]))
  );
}

function sameSnapshot(a: StepSnapshot, b: StepSnapshot) {
  return (
    sameChoice(a.choice, b.choice) &&
    a.choices.length === b.choices.length &&
    a.choices.every((choice, i) => sameChoice(choice, b.choices[i] ?? null)) &&
    a.note === b.note &&
    a.noteOpen === b.noteOpen &&
    a.noteRequired === b.noteRequired &&
    a.optional === b.optional
  );
}

// The same answer Send would deliver: a note the person can no longer see is
// never kept.
function answerOf(step: StepSnapshot): SurveyAnswer {
  if (step.choice === null) return null;
  return {
    ...step.choice,
    choices: step.choices,
    note: step.noteOpen ? step.note.trim() : "",
  };
}

// An optional step can be left with nothing picked; it is saved as skipped.
function isReady(step: StepSnapshot | undefined) {
  if (!step) return false;
  if (step.choice === null) return step.optional;
  return !(step.noteRequired && step.note.trim() === "");
}

type SurveyProps = Omit<React.ComponentProps<"div">, "onSubmit"> & {
  /**
   * Saves every answer at Finish, one per step in order (null for a skipped
   * step). Throw or reject to show the error and Retry. Nothing is sent if
   * the person leaves before Finish.
   */
  onSubmit?: (answers: SurveyAnswer[]) => void | Promise<void>;
  /** Reports each answer as the person moves on with Next or Finish. */
  onStep?: (answer: SurveyAnswer, index: number) => void;
  /** Runs when the person declines SurveyIntro. The survey then hides. */
  onDismiss?: () => void;
};

/**
 * A card that asks one question at a time. Write an optional SurveyIntro, each
 * SurveyStep directly inside Survey (an array from map works too), then
 * SurveyFooter and SurveyThanks.
 */
function Survey({
  onSubmit,
  onStep,
  onDismiss,
  className,
  style,
  children,
  ref,
  ...props
}: SurveyProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = React.useState(0);
  const [status, setStatus] = React.useState<SurveyStatus>("open");
  const [error, setError] = React.useState<unknown>(null);
  const [moved, setMoved] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const [steps, setSteps] = React.useState<ReadonlyMap<number, StepSnapshot>>(
    new Map(),
  );
  // The thank-you keeps the card's height, so the page around it does not
  // jump up.
  const [sentHeight, setSentHeight] = React.useState<number | null>(null);
  const answers = React.useRef<SurveyAnswer[]>([]);
  const sending = React.useRef(false);
  const focusStep = React.useRef(false);
  const thanksFocus = React.useRef(false);

  let count = 0;
  let hasIntro = false;
  const content = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && child.type === SurveyIntro) {
      hasIntro = true;
    }
    if (!React.isValidElement(child) || child.type !== SurveyStep) return child;
    return (
      <StepIndexContext.Provider value={count++}>
        {child}
      </StepIndexContext.Provider>
    );
  });

  const report = React.useCallback((step: number, snapshot: StepSnapshot) => {
    setSteps((current) => {
      const previous = current.get(step);
      if (previous && sameSnapshot(previous, snapshot)) return current;
      return new Map(current).set(step, snapshot);
    });
  }, []);

  const current = steps.get(index);
  const last = index === count - 1;
  const intro = hasIntro && !started;

  const deliver = async () => {
    if (sending.current) return;
    sending.current = true;
    const root = rootRef.current;
    const focusStarted = Boolean(root?.contains(document.activeElement));
    const submitted = Array.from(
      { length: count },
      (_, step) => answers.current[step] ?? null,
    );
    setStatus("sending");
    setError(null);
    const started = performance.now();
    try {
      if (onSubmit) {
        // onSubmit is the save itself, not an observer: its failure is the
        // error state, so it is awaited rather than isolated.
        // eslint-disable-next-line no-restricted-syntax
        await onSubmit(submitted);
      } else {
        console.info(
          "[Survey] No onSubmit, so nothing was saved. Pass onSubmit={(answers) => …} to store",
          submitted,
        );
      }
      // The line fills its last step before the thank-you replaces it, even
      // when the save returns at once.
      const wait = FILL_MS + FULL_HOLD_MS - (performance.now() - started);
      if (wait > 0) await new Promise((done) => setTimeout(done, wait));
      // Move focus to the thank-you only if it hasn't gone elsewhere.
      const active = document.activeElement;
      thanksFocus.current =
        focusStarted &&
        (active === document.body || Boolean(root?.contains(active)));
      setSentHeight(root ? root.getBoundingClientRect().height : null);
      setStatus("sent");
    } catch (caught) {
      setError(caught);
      setStatus("error");
    } finally {
      sending.current = false;
    }
  };

  const go = (step: number) => {
    // The button pressed may vanish or turn disabled on the new step, so focus
    // moves to the step itself.
    focusStep.current = true;
    setMoved(true);
    setIndex(step);
  };

  const leave = (answer: SurveyAnswer) => {
    if (status !== "open") return;
    answers.current[index] = answer;
    notify(onStep, answer, index);
    if (last) void deliver();
    else go(index + 1);
  };

  const next = () => {
    // Retry sends the same answers again.
    if (status === "error") return void deliver();
    if (current && isReady(current)) leave(answerOf(current));
  };

  const start = () => {
    focusStep.current = true;
    setMoved(true);
    setStarted(true);
  };

  const dismiss = () => {
    setDismissed(true);
    notify(onDismiss);
  };

  const back = () => {
    if (index === 0 || status === "sending" || status === "sent") return;
    setStatus("open");
    setError(null);
    go(index - 1);
  };

  // Steps differ in height, so the card eases from the old step's height to
  // the new one rather than jumping, and the page below follows. This is the
  // one place a widget animates height: transform or clip-path can't move the
  // page under the card. The height last seen at rest is the starting point,
  // or the animated height when a quick second press interrupts.
  const restHeight = React.useRef<number | null>(null);
  const resize = React.useRef<Animation | null>(null);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (!resize.current) restHeight.current = root.offsetHeight;
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const running = resize.current;
    if (!root || !moved || typeof root.animate !== "function") return;
    const from = running
      ? root.getBoundingClientRect().height
      : restHeight.current;
    running?.cancel();
    resize.current = null;
    const to = root.offsetHeight;
    restHeight.current = to;
    if (
      from === null ||
      Math.abs(from - to) < 1 ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = root.animate(
      { height: [`${from}px`, `${to}px`], overflow: ["hidden", "hidden"] },
      { duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
    resize.current = animation;
    animation.onfinish = animation.oncancel = () => {
      if (resize.current === animation) resize.current = null;
    };
  }, [index, moved, started]);

  React.useEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    rootRef.current
      ?.querySelector<HTMLElement>('[data-slot="survey-step"]:not([hidden])')
      ?.focus();
  }, [index, started]);

  const context: SurveyContextValue = {
    index,
    intro,
    count,
    status,
    error,
    moved,
    ready: isReady(current),
    report,
    next,
    back,
    start,
    dismiss,
    takeThanksFocus: () => {
      const take = thanksFocus.current;
      thanksFocus.current = false;
      return take;
    },
  };

  const sent = status === "sent";
  if (dismissed) return null;

  return (
    <SurveyContext.Provider value={context}>
      <div
        data-slot="survey"
        data-state={status}
        aria-busy={status === "sending"}
        style={sent && sentHeight ? { minHeight: sentHeight, ...style } : style}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        // The same surface and 12px edge as the feedback card.
        className={cn(
          "relative flex w-full max-w-84 flex-col gap-2 rounded-xl bg-card px-3 pt-2 pb-3 text-sm text-card-foreground shadow-sm ring-1 shadow-black/5 ring-foreground/8 data-[state=sent]:justify-center dark:inset-shadow-2xs dark:shadow-black/40 dark:inset-shadow-foreground/5",
          // Square like the feedback card when the host's Button is square.
          /(^|\s)rounded-none(\s|$)/.test(buttonVariants()) && "[--radius:0px]",
          className,
        )}
        {...props}
      >
        {!sent && !intro && count > 1 ? (
          // A wrapper with the card's corners clips the line to its rounding.
          <div
            aria-hidden="true"
            data-slot="survey-progress"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
          >
            <div className="h-0.5 bg-primary/15">
              <div
                className="h-full origin-left bg-primary transition-transform duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none rtl:origin-right"
                // Counts answered steps, so the first question starts empty
                // and Finish fills the last one.
                style={{
                  transform: `scaleX(${(status === "open" ? index : index + 1) / count})`,
                }}
              />
            </div>
          </div>
        ) : null}
        {content}
      </div>
    </SurveyContext.Provider>
  );
}

type SurveyIntroProps = React.ComponentProps<"div"> & {
  startLabel?: React.ReactNode;
  /** Pass null to leave out the button that declines the survey. */
  dismissLabel?: React.ReactNode;
};

/**
 * The opening slide, before the first step: any content, such as a
 * FeedbackTitle and FeedbackDescription, then Not now and Start. The progress
 * line and step count wait until Start.
 */
function SurveyIntro({
  startLabel = "Start",
  dismissLabel = "Not now",
  className,
  children,
  ...props
}: SurveyIntroProps) {
  const survey = useSurveyContext("SurveyIntro");
  if (!survey.intro) return null;

  return (
    <div
      data-slot="survey-intro"
      // Passes the card's corners down to the footer it ends with.
      className={cn("flex min-w-0 flex-col gap-2 rounded-[inherit]", className)}
      {...props}
    >
      {children}
      <div
        data-slot="survey-intro-footer"
        className="-mx-3 mt-0.5 -mb-3 flex min-w-0 items-center justify-end gap-2 rounded-b-[inherit] bg-muted/60 px-3 py-2.5"
      >
        {dismissLabel === null ? null : (
          <Button
            data-slot="survey-dismiss"
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => survey.dismiss()}
            className="text-muted-foreground transition-transform hover:text-foreground active:scale-[0.97]"
          >
            {dismissLabel}
          </Button>
        )}
        <Button
          data-slot="survey-start"
          type="button"
          size="sm"
          onClick={() => survey.start()}
          className="px-3.5 shadow-sm inset-shadow-2xs shadow-black/10 inset-shadow-white/25 transition-transform active:scale-[0.97]"
        >
          {startLabel}
        </Button>
      </div>
    </div>
  );
}

// Reads the step's pick and note for the survey around it.
function StepReport({ index, optional }: { index: number; optional: boolean }) {
  const { choice, choices, note, noteOpen, noteRequired } = useFeedback();
  const report = useSurveyContext("SurveyStep").report;
  const reported = React.useRef<StepSnapshot | null>(null);
  useIsomorphicLayoutEffect(() => {
    const snapshot = {
      choice,
      choices,
      note,
      noteOpen,
      noteRequired,
      optional,
    };
    // Compared here, not only in report's updater: under StrictMode and
    // Activity, a hydrating tree can hand that updater stale state, so a
    // report on every render never settles.
    if (reported.current && sameSnapshot(reported.current, snapshot)) return;
    reported.current = snapshot;
    report(index, snapshot);
  });
  return null;
}

type SurveyStepProps = Omit<
  FeedbackProps,
  "variant" | "onSubmit" | "submitOnPick"
> & {
  /** Lets Next or Finish move on with nothing picked. */
  optional?: boolean;
};

/**
 * One question. Holds the same parts as a Feedback card (Title, Description,
 * a picker, Note) without the card's own surface, footer or thank-you.
 */
function SurveyStep({
  optional = false,
  className,
  children,
  ...props
}: SurveyStepProps) {
  const survey = useSurveyContext("SurveyStep");
  const index = React.useContext(StepIndexContext);
  if (index === null) {
    throw new Error("SurveyStep must be written directly inside <Survey>.");
  }
  // Steps stay mounted while hidden, so Back finds each answer as it was.
  const shown =
    !survey.intro && survey.status !== "sent" && index === survey.index;

  return (
    <Feedback
      data-slot="survey-step"
      hidden={!shown}
      // Answers hold still while they are being sent and while Retry is
      // offered; Back unlocks them.
      inert={shown && survey.status !== "open"}
      tabIndex={-1}
      className={cn(
        "max-w-none rounded-none bg-transparent p-0 shadow-none ring-0 outline-none dark:inset-shadow-none",
        survey.moved && enterMotion,
        !shown && "hidden",
        className,
      )}
      {...props}
    >
      <StepReport index={index} optional={optional} />
      {children}
    </Feedback>
  );
}

type SurveyFooterProps = React.ComponentProps<"div"> & {
  nextLabel?: React.ReactNode;
  finishLabel?: React.ReactNode;
  backLabel?: React.ReactNode;
  retryLabel?: React.ReactNode;
  /** Replaces "Couldn't send.". A function receives what onSubmit threw. */
  errorLabel?: React.ReactNode | ((error: unknown) => React.ReactNode);
};

/**
 * "2 of 4" on the left, then Back (after the first step) and Next, which
 * reads Finish on the last step. A failed send shows its error just above.
 */
function SurveyFooter({
  nextLabel = "Next",
  finishLabel = "Finish",
  backLabel = "Back",
  retryLabel = "Retry",
  errorLabel,
  className,
  ...props
}: SurveyFooterProps) {
  const survey = useSurveyContext("SurveyFooter");
  if (survey.intro || survey.status === "sent" || survey.count === 0) {
    return null;
  }
  const sending = survey.status === "sending";
  const last = survey.index === survey.count - 1;
  const label = sending
    ? "pending"
    : survey.status === "error"
      ? "retry"
      : "idle";
  // Every label shares one grid cell, so the widest sets the width and the
  // button never resizes between Finish, the spinner and Retry.
  const cellClass =
    "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 data-[active=false]:invisible";
  const secondaryClass =
    "text-muted-foreground transition-[opacity,transform] hover:text-foreground not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground dark:aria-disabled:hover:bg-transparent";

  return (
    <>
      {survey.status === "error" ? (
        <div
          data-slot="survey-error"
          className={cn("flex min-w-0 items-start gap-1.5", enterMotion)}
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
            role="alert"
            className="min-w-0 flex-1 text-[0.8125rem] leading-[1.125rem] text-pretty text-destructive [overflow-wrap:anywhere]"
          >
            {typeof errorLabel === "function"
              ? errorLabel(survey.error)
              : (errorLabel ?? "Couldn’t send.")}
          </p>
        </div>
      ) : null}
      <div
        data-slot="survey-footer"
        className={cn(
          "-mx-3 mt-0.5 -mb-3 flex min-w-0 items-center justify-end gap-2 rounded-b-[inherit] bg-muted/60 px-3 py-2.5",
          className,
        )}
        {...props}
      >
        {survey.count > 1 ? (
          <span
            data-slot="survey-count"
            className="me-auto text-xs whitespace-nowrap text-muted-foreground tabular-nums"
          >
            {/* Isolated, so "1 of 4" keeps its order inside a right-to-left
                page instead of reading "of 4 1". */}
            <bdi>
              {survey.index + 1} of {survey.count}
            </bdi>
          </span>
        ) : null}
        {survey.index > 0 ? (
          <Button
            data-slot="survey-back"
            type="button"
            variant="ghost"
            size="sm"
            // Stays clickable while sending so the click doesn't fall through
            // and pull focus out; it does nothing until the send settles.
            aria-disabled={sending || undefined}
            onClick={() => survey.back()}
            className={secondaryClass}
          >
            <IconPlaceholder
              lucide="ChevronLeftIcon"
              tabler="IconChevronLeft"
              hugeicons="ArrowLeft01Icon"
              phosphor="CaretLeftIcon"
              remixicon="RiArrowLeftSLine"
              aria-hidden="true"
              data-icon="inline-start"
            />
            {backLabel}
          </Button>
        ) : null}
        <Button
          data-slot="survey-next"
          type="button"
          size="sm"
          disabled={!survey.ready && survey.status !== "error"}
          // Sending keeps the button focusable, so focus stays on it for Retry.
          aria-disabled={sending || undefined}
          onClick={() => survey.next()}
          // Only opacity and the press scale ease, so a keyboard focus ring
          // appears at once.
          className="grid px-3.5 shadow-sm inset-shadow-2xs shadow-black/10 inset-shadow-white/25 transition-[opacity,transform] not-aria-disabled:active:scale-[0.97] aria-disabled:opacity-70"
        >
          <span data-active={label === "idle"} className={cellClass}>
            {last ? finishLabel : nextLabel}
          </span>
          <span data-active={label === "pending"} className={cellClass}>
            <IconPlaceholder
              lucide="LoaderCircleIcon"
              tabler="IconLoader2"
              hugeicons="Loading03Icon"
              phosphor="SpinnerGapIcon"
              remixicon="RiLoader4Line"
              aria-hidden="true"
              className={cn(
                "size-3.5 motion-reduce:animate-none",
                label === "pending" && "animate-spin",
              )}
            />
            <span className="sr-only">Sending</span>
          </span>
          <span data-active={label === "retry"} className={cellClass}>
            {retryLabel}
          </span>
        </Button>
      </div>
    </>
  );
}

/**
 * Replaces the steps once the answers are saved. Children are free-form (a
 * reward, a code, a link); without them it shows a check and a thank-you line.
 */
function SurveyThanks({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const survey = useSurveyContext("SurveyThanks");
  const takeThanksFocus = survey.takeThanksFocus;
  const node = React.useRef<HTMLDivElement>(null);
  const sent = survey.status === "sent";
  React.useEffect(() => {
    if (sent && takeThanksFocus()) node.current?.focus();
  }, [sent, takeThanksFocus]);
  // The empty live region waits in place, so the thank-you arrives as a change
  // that screen readers announce.
  if (!sent) return <div ref={node} role="status" className="sr-only" />;

  return (
    <div
      ref={node}
      data-slot="survey-thanks"
      role="status"
      tabIndex={-1}
      // This element was the hidden live region a moment ago, so it must not
      // ease between the two: only its entrance runs.
      className={cn(
        "flex min-w-0 flex-col transition-none outline-none",
        enterMotion,
        "slide-in-from-bottom-1 motion-reduce:slide-in-from-bottom-0",
        children === undefined &&
          "items-center justify-center gap-2 py-4 text-center text-sm leading-5 font-medium text-balance [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <span
            aria-hidden="true"
            // Hosts that define --success and --success-foreground get their
            // own pair.
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--success,oklch(0.55_0.14_155))] text-[var(--success-foreground,var(--card))] transition-[scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-[var(--success,oklch(0.77_0.13_155))] forced-colors:text-[color:CanvasText] starting:scale-90 motion-reduce:starting:scale-100 [&_svg]:size-5"
          >
            <IconPlaceholder
              lucide="CheckIcon"
              tabler="IconCheck"
              hugeicons="Tick02Icon"
              phosphor="CheckIcon"
              remixicon="RiCheckLine"
            />
          </span>
          Thanks for the feedback!
        </>
      )}
    </div>
  );
}

export {
  Survey,
  SurveyIntro,
  SurveyStep,
  SurveyFooter,
  SurveyThanks,
  type SurveyProps,
  type SurveyIntroProps,
  type SurveyStepProps,
  type SurveyFooterProps,
  type SurveyAnswer,
};
