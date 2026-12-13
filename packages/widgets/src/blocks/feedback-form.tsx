"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import {
  Feedback,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackSubmission,
} from "../feedback";

const KINDS = [
  {
    value: "bug",
    label: "Bug",
    tone: "negative",
    prompt: "What happened, and what did you expect?",
  },
  {
    value: "idea",
    label: "Idea",
    tone: "neutral",
    prompt: "What would make it better?",
  },
  {
    value: "other",
    label: "Other",
    tone: "neutral",
    prompt: "What’s on your mind?",
  },
] as const;

export type FeedbackFormKind = (typeof KINDS)[number]["value"];

export type FeedbackFormProps = {
  title?: React.ReactNode;
  /** Replaces the note's prompt, which otherwise follows the pick. */
  placeholder?: string;
  /** Starts with Bug, Idea or Other already picked. */
  defaultKind?: FeedbackFormKind;
  /**
   * Saves `{ value, label, note }`: value is "bug", "idea" or "other". Throw
   * to show the error and Retry. Without it, nothing is sent or stored.
   */
  onSubmit?: (feedback: FeedbackSubmission) => void | Promise<void>;
  /** Shows a close button in the corner, for a popover, dialog or toast. */
  onClose?: () => void;
  thanks?: React.ReactNode;
  /** Focuses the note when the card appears, as a toast or dialog opening it should. */
  autoFocus?: boolean;
  disabled?: boolean;
  className?: string;
};

// The close button can't go while a report is sending, or its failure could
// not be retried.
function CloseButton({ close }: { close: () => void }) {
  const { state } = useFeedback();
  const sending = state === "sending";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Close feedback"
      aria-disabled={sending || undefined}
      onClick={() => {
        if (!sending) close();
      }}
      className="absolute top-1 end-1 text-muted-foreground hover:text-foreground aria-disabled:opacity-50"
    >
      <X aria-hidden="true" />
    </Button>
  );
}

/**
 * A feedback card: Bug, Idea or Other, then a note that is always open. Send
 * waits for a pick and some text.
 */
export function FeedbackForm({
  title = "Send feedback",
  placeholder,
  defaultKind,
  onSubmit,
  onClose,
  thanks = "Got it. We read every message.",
  autoFocus,
  disabled,
  className,
}: FeedbackFormProps) {
  return (
    <Feedback
      defaultValue={defaultKind ?? null}
      onSubmit={onSubmit}
      disabled={disabled}
      className={className}
    >
      <FeedbackTitle className={cn(onClose && "pe-8")}>{title}</FeedbackTitle>
      <FeedbackChoices>
        {KINDS.map((kind) => (
          <FeedbackChoice
            key={kind.value}
            value={kind.value}
            label={kind.label}
            tone={kind.tone}
          >
            {kind.label}
          </FeedbackChoice>
        ))}
      </FeedbackChoices>
      <FeedbackNote
        when="always"
        required
        autoFocus={autoFocus}
        placeholder={(choices) =>
          placeholder ??
          KINDS.find((kind) => kind.value === choices[0]?.value)?.prompt ??
          "Pick one above, then tell us more"
        }
      />
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks>{thanks}</FeedbackThanks>
      {onClose ? <CloseButton close={onClose} /> : null}
    </Feedback>
  );
}
