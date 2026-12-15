"use client";

import * as React from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import {
  Feedback,
  FeedbackDescription,
  FeedbackError,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackSubmission,
} from "../feedback";

const reasons = [
  {
    value: "too-expensive",
    label: "Too expensive",
    prompt: "What would make it worth the price?",
  },
  {
    value: "not-working",
    label: "Something didn’t work",
    prompt: "What didn’t work?",
  },
  {
    value: "missing-feature",
    label: "Missing a feature I need",
    prompt: "What’s missing?",
  },
  {
    value: "switching",
    label: "Switching to another tool",
    prompt: "What are you switching to?",
  },
  { value: "other", label: "Other", prompt: "Tell us more" },
] as const;

export type CancelFlowSurveyProps = {
  /** Saves the reason and note. It runs first; throw to stop the cancel. */
  onSubmit?: (feedback: FeedbackSubmission) => void | Promise<void>;
  /** Runs your real cancellation after the reason is saved. */
  cancelPlan: () => void | Promise<void>;
  planName?: string;
  endsOn?: string;
};

// Keep my plan stays in reach before a reason is picked, unlike the card's
// own footer, which waits for a pick.
function PlanActions() {
  const { state } = useFeedback();
  if (state === "sent") return null;
  return (
    <div className="-mx-3 mt-0.5 -mb-3 flex min-w-0 flex-wrap items-center justify-end gap-2 rounded-b-[inherit] bg-muted/60 px-3 py-2.5">
      <DialogClose asChild>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
        >
          Keep my plan
        </Button>
      </DialogClose>
      <FeedbackSend>Cancel plan</FeedbackSend>
    </div>
  );
}

// The thank-you stays up long enough to read, then the dialog closes.
function CloseAfterThanks({ close }: { close: () => void }) {
  const { state } = useFeedback();
  React.useEffect(() => {
    if (state !== "sent") return;
    const timer = window.setTimeout(close, 2000);
    return () => window.clearTimeout(timer);
  }, [state, close]);
  return null;
}

export function CancelFlowSurvey({
  onSubmit: save,
  cancelPlan,
  planName = "Pro",
  endsOn,
}: CancelFlowSurveyProps) {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  // A retry after a failed cancellation must not save the same reason twice.
  const savedRef = React.useRef<string | null>(null);
  const close = React.useCallback(() => setOpen(false), []);
  const title = `Cancel your ${planName} plan?`;
  return (
    <Dialog
      open={open}
      // A running cancellation keeps the dialog open, so it cannot be
      // started twice or overtaken by Keep my plan.
      onOpenChange={(next) => {
        if (!next && busy) return;
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">Cancel plan</Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto bg-transparent p-0 ring-0 sm:max-w-sm"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {/* Saving the reason and cancelling are one send, so a failed
            cancellation keeps the reason and note for Retry. */}
        <Feedback
          onSubmit={async (feedback) => {
            setBusy(true);
            try {
              const key = JSON.stringify(feedback);
              if (savedRef.current !== key) {
                await save?.(feedback);
                savedRef.current = key;
              }
              await cancelPlan();
            } finally {
              setBusy(false);
            }
          }}
          className="max-w-none"
        >
          <FeedbackTitle>{title}</FeedbackTitle>
          <FeedbackDescription>
            You’ll keep {planName} until{" "}
            {endsOn ?? "the end of this billing period"}. Before you go, why are
            you leaving?
          </FeedbackDescription>
          <FeedbackOptions>
            {reasons.map((reason) => (
              <FeedbackOption
                key={reason.value}
                value={reason.value}
                notePlaceholder={reason.prompt}
              >
                {reason.label}
              </FeedbackOption>
            ))}
          </FeedbackOptions>
          <FeedbackNote />
          <FeedbackError>Couldn’t cancel your plan.</FeedbackError>
          <PlanActions />
          <FeedbackThanks>
            Your plan is cancelled. Thanks for telling us.
          </FeedbackThanks>
          <CloseAfterThanks close={close} />
        </Feedback>
      </DialogContent>
    </Dialog>
  );
}
