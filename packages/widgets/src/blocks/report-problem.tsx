"use client";

import * as React from "react";
import { MessageSquareWarning } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import {
  Feedback,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackError,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackSubmission,
  type FeedbackValue,
} from "../feedback";

const problems = [
  {
    value: "broken",
    label: "Broken",
    prompt: "What happened? What did you expect?",
  },
  { value: "confusing", label: "Confusing", prompt: "What was unclear?" },
  { value: "other", label: "Other", prompt: "Tell us what happened" },
] as const;

/** What `onSubmit` receives: the pick and note, plus the page it came from. */
export type ProblemReport = FeedbackSubmission & { page: string };

export type ReportProblemProps = {
  /** Saves the report. Throw or reject to show the error and Retry. */
  onSubmit?: (report: ProblemReport) => void | Promise<void>;
  label?: string;
};

// Cancel stays in reach before a kind is picked, unlike the card's own
// footer, which waits for a pick.
function DialogActions({ close }: { close: () => void }) {
  const { state } = useFeedback();
  if (state === "sent") return null;
  return (
    <div className="-mx-3 mt-0.5 -mb-3 flex min-w-0 items-center justify-end gap-2 rounded-b-[inherit] bg-muted/60 px-3 py-2.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={state === "sending"}
        onClick={close}
        className="text-muted-foreground hover:text-foreground"
      >
        Cancel
      </Button>
      <FeedbackSend />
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

// What the dialog needs to know about the form inside it: whether a send is
// running, and the draft of a send that failed.
type Guard = {
  busy: boolean;
  failed: boolean;
  draft: { value: FeedbackValue | null; note: string } | null;
};

// A send in flight keeps the dialog open, or a failed save would land on
// nothing. A failed send's draft survives a close and comes back on reopen.
function KeepDraft({ guard }: { guard: React.RefObject<Guard> }) {
  const { state, value, note, setValue, setNote } = useFeedback();
  React.useEffect(() => {
    const { draft } = guard.current;
    if (!draft) return;
    setValue(draft.value);
    setNote(draft.note);
  }, [guard, setValue, setNote]);
  React.useEffect(() => {
    guard.current.busy = state === "sending";
    guard.current.failed = state === "error";
    if (state === "error") guard.current.draft = { value, note };
    if (state === "sent") guard.current.draft = null;
  }, [guard, state, value, note]);
  return null;
}

export function ReportProblem({
  onSubmit: save,
  label = "Report a problem",
}: ReportProblemProps) {
  const [open, setOpen] = React.useState(false);
  const guard = React.useRef<Guard>({
    busy: false,
    failed: false,
    draft: null,
  });
  const toggle = React.useCallback((next: boolean) => {
    if (!next && guard.current.busy) return;
    if (!next && !guard.current.failed) guard.current.draft = null;
    setOpen(next);
  }, []);
  const close = React.useCallback(() => toggle(false), [toggle]);
  // Cancel is a choice to drop the draft; Escape and an overlay click are not.
  const cancel = React.useCallback(() => {
    guard.current.failed = false;
    toggle(false);
  }, [toggle]);
  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger asChild>
        <Button variant="ghost">
          <MessageSquareWarning aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto bg-transparent p-0 ring-0 sm:max-w-sm"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <Feedback
          onSubmit={(feedback) =>
            save?.({ ...feedback, page: window.location.pathname })
          }
          className="max-w-none"
        >
          <FeedbackTitle>What went wrong?</FeedbackTitle>
          <FeedbackChoices>
            {problems.map((problem) => (
              <FeedbackChoice
                key={problem.value}
                value={problem.value}
                label={problem.label}
              >
                {problem.label}
              </FeedbackChoice>
            ))}
          </FeedbackChoices>
          <FeedbackNote
            required
            placeholder={([pick]) =>
              problems.find((problem) => problem.value === pick?.value)?.prompt
            }
          />
          <FeedbackError />
          <DialogActions close={cancel} />
          <FeedbackThanks>Got it. Sorry about that.</FeedbackThanks>
          <CloseAfterThanks close={close} />
          <KeepDraft guard={guard} />
        </Feedback>
      </DialogContent>
    </Dialog>
  );
}
