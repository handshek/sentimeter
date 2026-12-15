"use client";

import * as React from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Feedback,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackSend,
  FeedbackThanks,
  FeedbackThumbs,
  FeedbackTitle,
  useFeedback,
} from "../feedback";

const DEFAULT_REASONS = [
  "Not accurate",
  "Didn’t follow instructions",
  "Too long",
  "Unsafe",
  "Other",
];

// Arrow keys move the pick; Enter sends it. Nothing on screen says so, so the
// group is described to screen readers.
function SendHint({ id }: { id: string }) {
  const { state } = useFeedback();
  if (state === "sent") return null;
  return (
    <span id={id} className="sr-only">
      Use the arrow keys to choose, then press Enter to send.
    </span>
  );
}

// Going back mid-send would hide a failure the person never sees.
function BackButton({ onClick }: { onClick: () => void }) {
  const { state } = useFeedback();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={state === "sending"}
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground"
    >
      Cancel
    </Button>
  );
}

export type ResponseFeedbackSubmission = {
  /** True for thumbs up, false for thumbs down. */
  helpful: boolean;
  /** The reasons picked after thumbs down, in the order they were picked. */
  reasons: string[];
  /** Empty when the person skipped the note. */
  note: string;
  responseId?: string;
};

export type ResponseFeedbackProps = {
  /** Your id for the answer, sent with the vote. */
  responseId?: string;
  question?: string;
  /** Offered as chips after thumbs down; several can be picked. */
  reasons?: readonly string[];
  /** Saves the vote. Throw to show the error and Retry. */
  onSubmit?: (feedback: ResponseFeedbackSubmission) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
};

/**
 * Thumbs under an AI or chat answer. Thumbs up sends at once; thumbs down
 * asks what went wrong, with reasons as chips and an optional note.
 */
export function ResponseFeedback({
  responseId,
  question = "Was this helpful?",
  reasons = DEFAULT_REASONS,
  onSubmit: save,
  disabled,
  className,
}: ResponseFeedbackProps) {
  const [asking, setAsking] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const hint = React.useId();
  // The control that was pressed goes away when the bar changes, so focus
  // moves to the first reason, or back to thumbs down after Cancel.
  const moved = React.useRef(false);
  React.useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current
      ?.querySelector<HTMLInputElement>(
        asking ? "input" : 'input[type="radio"][value="2"]',
      )
      ?.focus();
  }, [asking]);

  const submit = (feedback: Omit<ResponseFeedbackSubmission, "responseId">) =>
    save?.({ ...feedback, ...(responseId ? { responseId } : {}) });

  if (asking) {
    return (
      <Feedback
        key="reasons"
        ref={root}
        variant="inline"
        disabled={disabled}
        className={className}
        onSubmit={(feedback) =>
          submit({
            helpful: false,
            reasons: feedback.choices.map((choice) => choice.label),
            note: feedback.note,
          })
        }
      >
        {/* Open, the bar is a box: its parts share one 12px edge, like the
            card, instead of the pill's 8px controls and 16px text. */}
        <FeedbackTitle className="ps-3">What went wrong?</FeedbackTitle>
        <FeedbackOptions multiple className="px-3">
          {reasons.map((reason) => (
            <FeedbackOption key={reason} value={reason}>
              {reason}
            </FeedbackOption>
          ))}
        </FeedbackOptions>
        <FeedbackNote
          when="always"
          placeholder="Tell us more (optional)"
          className="mx-3"
        />
        <FeedbackError />
        <FeedbackFooter className="[&>:first-child]:ms-3 [&>:last-child]:me-3">
          <BackButton
            onClick={() => {
              moved.current = true;
              setAsking(false);
            }}
          />
          <FeedbackSend />
        </FeedbackFooter>
        <FeedbackThanks>Thanks for the feedback</FeedbackThanks>
      </Feedback>
    );
  }

  return (
    <Feedback
      key="vote"
      ref={root}
      variant="inline"
      submitOnPick
      disabled={disabled}
      className={className}
      // Thumbs down saves nothing yet: it swaps the bar for the reasons, and
      // the vote is sent with them.
      onSubmit={(feedback) => {
        if (feedback.value !== 2)
          return submit({ helpful: true, reasons: [], note: "" });
        moved.current = true;
        setAsking(true);
      }}
    >
      <FeedbackTitle>{question}</FeedbackTitle>
      <FeedbackThumbs aria-describedby={hint} />
      <SendHint id={hint} />
      <FeedbackError />
      <FeedbackThanks>Thanks for the feedback</FeedbackThanks>
    </Feedback>
  );
}
