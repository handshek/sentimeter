"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { FeedbackForm, type FeedbackFormSubmission } from "./feedback-form";

const PROBLEM_EVENT = "sentimeter:problem";
const SHOWN_KEY = "sentimeter:toast-feedback-shown";
const DEAD_CLICKS = 3;
const DEAD_CLICK_WINDOW_MS = 1000;
const CLOSE_AFTER_MS = 2000;
const INTERACTIVE =
  "a,button,input,select,textarea,summary,label,[role=button],[role=link],[contenteditable=true],[tabindex]:not([tabindex='-1'])";

/** Call after a failed request or action to offer the feedback toast. */
export function reportProblem(error?: unknown) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PROBLEM_EVENT, { detail: { error } }));
}

function alreadyShown() {
  try {
    return window.sessionStorage.getItem(SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

function markShown() {
  try {
    window.sessionStorage.setItem(SHOWN_KEY, "1");
  } catch {
    // Without storage the toast can only limit itself per page load.
  }
}

function describe(error: unknown) {
  if (error === undefined) return undefined;
  const { name, message } =
    error instanceof Error
      ? error
      : { name: "Error", message: String(error ?? "") };
  return { name, message: message.slice(0, 300) };
}

export type ToastFeedbackSubmission = FeedbackFormSubmission & {
  /** What reportProblem received, when it received an error. */
  error?: { name: string; message: string };
};

export type ToastFeedbackProps = {
  /** Offer the toast after repeated clicks on something that does nothing. */
  detectDeadClicks?: boolean;
  message?: string;
  actionLabel?: string;
  /** The card's title once the toast opens it. */
  title?: string;
  placeholder?: string;
  /** Saves the report. Throw to show the error and Retry. */
  onSubmit?: (feedback: ToastFeedbackSubmission) => void | Promise<void>;
  className?: string;
};

/**
 * Mount once near the app root. After `reportProblem()` or repeated dead
 * clicks, at most once per session, a quiet toast asks whether something is
 * broken. Its button opens the feedback card, with Bug picked and the error
 * attached.
 */
export function ToastFeedback({
  detectDeadClicks = true,
  message = "Something not working?",
  actionLabel = "Tell us",
  title = "What happened?",
  placeholder,
  onSubmit: save,
  className,
}: ToastFeedbackProps) {
  const [phase, setPhase] = React.useState<"hidden" | "toast" | "form">(
    "hidden",
  );
  const [error, setError] = React.useState<unknown>();
  const [sent, setSent] = React.useState(false);
  const shownRef = React.useRef(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  // The toast unmounts on close, so focus goes back to where the person was.
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  // A report still sending stays open, or its failure could not be retried.
  const sendingRef = React.useRef(false);

  const hide = React.useCallback(() => {
    if (sendingRef.current) return;
    const hadFocus = Boolean(rootRef.current?.contains(document.activeElement));
    setPhase("hidden");
    const target = returnFocusRef.current;
    if (hadFocus && target?.isConnected) target.focus();
  }, []);

  const offer = React.useCallback((nextError?: unknown) => {
    if (shownRef.current || alreadyShown()) return;
    shownRef.current = true;
    const active = document.activeElement;
    returnFocusRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    markShown();
    setError(nextError);
    setPhase("toast");
  }, []);

  React.useEffect(() => {
    const onProblem = (event: Event) =>
      offer((event as CustomEvent<{ error?: unknown }>).detail?.error);
    window.addEventListener(PROBLEM_EVENT, onProblem);
    return () => window.removeEventListener(PROBLEM_EVENT, onProblem);
  }, [offer]);

  React.useEffect(() => {
    if (!detectDeadClicks) return;
    let target: EventTarget | null = null;
    let times: number[] = [];
    const onClick = (event: MouseEvent) => {
      const element = event.target;
      if (!(element instanceof Element)) return;
      if (element.closest(INTERACTIVE) || rootRef.current?.contains(element)) {
        times = [];
        return;
      }
      const now = event.timeStamp;
      if (element !== target) {
        target = element;
        times = [];
      }
      times = [...times.filter((t) => now - t < DEAD_CLICK_WINDOW_MS), now];
      if (times.length >= DEAD_CLICKS) {
        times = [];
        offer();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [detectDeadClicks, offer]);

  React.useEffect(() => {
    if (phase === "hidden") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase, hide]);

  // The thank-you shows for a moment, then the card closes itself.
  React.useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(hide, CLOSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [sent, hide]);

  if (phase === "hidden") return null;

  // The toast is fixed, so it can live at the end of the body: wherever it is
  // mounted, forward Tab still reaches it, which a copy mounted above the
  // person's place in the page would skip.
  return createPortal(
    <div
      ref={rootRef}
      data-slot="feedback-toast"
      className={cn(
        "fixed inset-x-4 bottom-4 z-50 flex justify-end sm:start-auto sm:end-4 sm:w-84",
        className,
      )}
    >
      {phase === "toast" ? (
        // The inline bar's quiet surface: one edge, a soft shadow.
        <div
          role="status"
          aria-live="polite"
          className="flex w-full min-w-0 items-center gap-2 rounded-xl bg-card py-2 ps-3 pe-2 text-sm text-card-foreground shadow-md ring-1 ring-foreground/8"
        >
          <span className="min-w-0 flex-1 leading-5 font-medium">
            {message}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPhase("form")}
          >
            {actionLabel}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss"
            onClick={hide}
            className="text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <FeedbackForm
          title={title}
          placeholder={placeholder}
          defaultKind="bug"
          contact={false}
          autoFocus
          onClose={hide}
          className="max-w-none shadow-md"
          onSubmit={async (feedback) => {
            sendingRef.current = true;
            try {
              const attached = describe(error);
              await save?.({
                ...feedback,
                ...(attached ? { error: attached } : {}),
              });
              setSent(true);
            } finally {
              sendingRef.current = false;
            }
          }}
        />
      )}
    </div>,
    document.body,
  );
}
