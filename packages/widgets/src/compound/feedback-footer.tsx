"use client";

import * as React from "react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { useFeedbackContext } from "./feedback-context";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import { feedbackStyles } from "../design-system";
import type { WidgetState, RatingWidgetType } from "../types";

/**
 * Tracks the card's idle height so the thank-you can replace the card
 * without the page moving.
 */
export function useIdleHeight(state: WidgetState) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number>();
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (state !== "idle" || !node || typeof ResizeObserver === "undefined")
      return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [state]);
  return {
    ref,
    style: state === "done" && height ? { minHeight: height } : undefined,
  };
}

/** The centred thank-you that replaces a finished card. */
export const FeedbackThanks = React.forwardRef<
  HTMLDivElement,
  {
    message: React.ReactNode;
    description?: React.ReactNode;
    className?: string;
  }
>(function FeedbackThanks({ message, description, className }, ref) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-slot="feedback-status"
      className={cn(feedbackStyles.success, feedbackStyles.focus, className)}
    >
      <span aria-hidden="true" className={feedbackStyles.successBadge}>
        <Check />
      </span>
      <span className={feedbackStyles.successTitle}>{message}</span>
      {description ? (
        <span className={feedbackStyles.successDescription}>{description}</span>
      ) : null}
    </div>
  );
});

// The thank-you follows what was sent, so a host gets the right words without
// writing them. Any thankYouMessage or thankYouDescription passed in wins.
function thankYouCopy({
  widgetType,
  value,
  negative,
  noted,
}: {
  widgetType: RatingWidgetType;
  value: number | null;
  negative: boolean;
  noted: boolean;
}) {
  if (noted && negative)
    return {
      message: "Thanks, we'll look into it.",
      description: "Your note went straight to the team.",
    };
  if (noted)
    return {
      message: "Thanks for the feedback!",
      description: "Your note went straight to the team.",
    };
  if (negative)
    return {
      message: "Thanks for the feedback!",
      description: "We'll use it to make things better.",
    };
  if (widgetType === "thumbs" && value === 1)
    return {
      message: "Glad it worked!",
      description: "Thanks for letting us know.",
    };
  if (widgetType === "nps")
    return {
      message: "Thanks for the feedback!",
      description: "Glad you'd recommend us.",
    };
  return {
    message: "Thanks for the feedback!",
    description: "Glad it went well.",
  };
}

export type FeedbackFooterProps = {
  submitLabel?: string;
  /** Clears the unsent choice and comment. */
  cancelLabel?: string;
  showCancel?: boolean;
  /** Defaults to words that fit the outcome, such as "Glad it worked!". */
  thankYouMessage?: React.ReactNode;
  /** A quieter line under the thank-you in the stacked card. */
  thankYouDescription?: React.ReactNode;
  /** A short note at the start of the inline action strip. */
  hint?: React.ReactNode;
  className?: string;
};

export function FeedbackFooter({
  submitLabel = "Submit",
  cancelLabel = "Cancel",
  showCancel = true,
  thankYouMessage,
  thankYouDescription,
  hint,
  className,
}: FeedbackFooterProps) {
  const {
    state,
    submitError,
    disabled,
    submitSelected,
    reset,
    text,
    containerRef,
    selectionHadFocusRef,
    layout,
    showFollowUp,
    sendsOnPick,
    selectedValue,
    negativePick,
    widgetType,
    sentNote,
  } = useFeedbackContext();
  const copy = thankYouCopy({
    widgetType,
    value: selectedValue,
    negative: negativePick,
    noted: sentNote,
  });
  const inline = layout === "inline";
  const actionsRef = React.useRef<HTMLDivElement>(null);
  const [actionHeight, setActionHeight] = React.useState(0);
  const submitButtonRef = React.useRef<HTMLButtonElement>(null);
  const successRef = React.useRef<HTMLDivElement>(null);
  const shouldFocusSuccessRef = React.useRef(false);
  const actionStyle = actionHeight
    ? { minHeight: `max(var(--feedback-action-height), ${actionHeight}px)` }
    : undefined;
  const sending = state === "submitting";
  // A retry keeps its row mounted so focus stays on Try again.
  const [retryValue, setRetryValue] = React.useState<number | null>(null);
  const retrying =
    sending && retryValue !== null && retryValue === selectedValue;

  React.useEffect(() => {
    const activeElement = document.activeElement;
    const focusMovedOutside =
      activeElement !== document.body &&
      activeElement !== null &&
      !containerRef.current?.contains(activeElement);

    if (
      state === "done" &&
      (shouldFocusSuccessRef.current || selectionHadFocusRef.current) &&
      !focusMovedOutside
    ) {
      successRef.current?.focus();
    }
  }, [containerRef, selectionHadFocusRef, state]);

  if (state === "done" && !inline) {
    return (
      <FeedbackThanks
        ref={successRef}
        message={thankYouMessage === undefined ? copy.message : thankYouMessage}
        description={
          thankYouDescription === undefined
            ? copy.description
            : thankYouDescription
        }
        className={className}
      />
    );
  }

  if (state === "done") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-slot="feedback-status"
        className={cn(
          feedbackStyles.success,
          inline && feedbackStyles.inlineSuccess,
          feedbackStyles.focus,
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            feedbackStyles.successBadge,
            feedbackStyles.inlineSuccessBadge,
          )}
        >
          <Check />
        </span>
        <span className={feedbackStyles.successTitle}>
          {thankYouMessage === undefined ? copy.message : thankYouMessage}
        </span>
      </div>
    );
  }

  if (state !== "selected" && !sending) return null;

  const sendingStatus = sending ? (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      Sending feedback
    </p>
  ) : null;

  // A pick that sends on its own has nothing to confirm.
  if (!showFollowUp && sendsOnPick && !submitError && !retrying) {
    return sendingStatus;
  }

  const pending = disabled || sending;
  const error = submitError ? (
    <p
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        feedbackStyles.error,
        inline ? feedbackStyles.inlineError : feedbackStyles.stackedError,
      )}
    >
      <CircleAlert className={feedbackStyles.errorIcon} aria-hidden="true" />
      <span>{submitError.message}</span>
    </p>
  ) : null;

  // The inline bar confirms a pick with its own check, so it needs no strip.
  if (inline && !showFollowUp && !sendsOnPick) {
    if (!error) return sendingStatus;
    return (
      <div
        data-slot="feedback-footer"
        className={cn(feedbackStyles.inlineConfirmFooter, className)}
      >
        {error}
      </div>
    );
  }

  return (
    <div
      data-slot="feedback-footer"
      className={cn(
        inline ? feedbackStyles.inlineFooter : feedbackStyles.footer,
        className,
      )}
    >
      {sendingStatus}
      {/* The error sits right under the note it is about. */}
      {error}
      <div
        className={inline ? feedbackStyles.inlineStrip : feedbackStyles.strip}
      >
        {inline && hint ? <p className={feedbackStyles.hint}>{hint}</p> : null}
        <div
          ref={actionsRef}
          className={
            inline ? feedbackStyles.inlineActions : feedbackStyles.actions
          }
          style={actionStyle}
        >
          {showCancel ? (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setRetryValue(null);
                reset();
              }}
              className={cn(
                feedbackStyles.action,
                inline && feedbackStyles.compactAction,
                feedbackStyles.cancel,
                feedbackStyles.focus,
              )}
            >
              {cancelLabel}
            </Button>
          ) : null}
          <Button
            ref={submitButtonRef}
            type="button"
            disabled={pending}
            aria-busy={state === "submitting" || undefined}
            onClick={() => {
              const height = actionsRef.current?.offsetHeight ?? 0;
              setActionHeight((previousHeight) =>
                Math.max(previousHeight, height),
              );
              shouldFocusSuccessRef.current =
                document.activeElement === submitButtonRef.current;
              setRetryValue(submitError ? selectedValue : null);
              void submitSelected(text);
            }}
            onBlur={(event) => {
              if (event.relatedTarget) shouldFocusSuccessRef.current = false;
            }}
            className={cn(
              feedbackStyles.action,
              inline && feedbackStyles.compactAction,
              feedbackStyles.submit,
              feedbackStyles.focus,
            )}
          >
            {state === "submitting" ? (
              <>
                <LoaderCircle
                  className={cn(
                    feedbackStyles.statusIcon,
                    "animate-spin text-current motion-reduce:animate-none",
                  )}
                  aria-hidden="true"
                />
                Sending…
              </>
            ) : submitError ? (
              "Try again"
            ) : (
              submitLabel
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
