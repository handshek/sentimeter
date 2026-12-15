"use client";

import * as React from "react";
import { MessageSquareText } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import { cn } from "@workspace/ui/lib/utils";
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

const corners = {
  "bottom-right": "right-4 bottom-4",
  "bottom-left": "bottom-4 left-4",
} as const;

const phoneQuery = "(max-width: 639px)";

const kinds = [
  {
    value: "bug",
    label: "Bug",
    tone: "negative",
    prompt: "What happened? What did you expect?",
  },
  {
    value: "idea",
    label: "Idea",
    tone: "positive",
    prompt: "What would make it better?",
  },
  { value: "other", label: "Other", tone: "neutral", prompt: "Tell us more" },
] as const;

/** What `onSubmit` receives: the pick and note, plus the page it came from. */
export type FloatingFeedbackReport = FeedbackSubmission & { page: string };

export type FloatingFeedbackProps = {
  /** Saves the report. Throw or reject to show the error and Retry. */
  onSubmit?: (report: FloatingFeedbackReport) => void | Promise<void>;
  corner?: keyof typeof corners;
  label?: string;
};

// The thank-you stays up long enough to read, then the container closes.
function CloseAfterThanks({ close }: { close: () => void }) {
  const { state } = useFeedback();
  React.useEffect(() => {
    if (state !== "sent") return;
    const timer = window.setTimeout(close, 2000);
    return () => window.clearTimeout(timer);
  }, [state, close]);
  return null;
}

// What the container needs to know about the form inside it: whether a send
// is running, and the draft of a send that failed.
type Guard = {
  busy: boolean;
  failed: boolean;
  draft: { value: FeedbackValue | null; note: string } | null;
};

// A send in flight keeps the container open, or a failed save would land on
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

// Cancel stays in reach before a kind is picked, unlike the card's own
// footer, which waits for a pick.
function Actions({ close }: { close: () => void }) {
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

// Keeps Tab inside the popover without making the page modal. The popover
// primitives differ on whether they trap focus, so the wrap is done here.
function trapTab(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;
  const box = event.currentTarget;
  const stops = Array.from(
    box.querySelectorAll<HTMLElement>("input, textarea, button"),
  ).filter(
    (stop) =>
      !(stop as HTMLInputElement).disabled &&
      // Only the checked radio of a group is a tab stop.
      !(
        stop instanceof HTMLInputElement &&
        stop.type === "radio" &&
        !stop.checked &&
        box.querySelector(`input[name="${stop.name}"]:checked`)
      ),
  );
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = document.activeElement;
  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first?.focus();
  } else if (event.shiftKey && (active === first || active === box)) {
    event.preventDefault();
    last?.focus();
  }
}

export function FloatingFeedback({
  onSubmit: save,
  corner = "bottom-right",
  label = "Feedback",
}: FloatingFeedbackProps) {
  const [open, setOpen] = React.useState(false);
  // A bottom sheet keeps the text box above the phone keyboard; a popover
  // stays out of the way on larger screens. The choice is made when the form
  // opens, so rotating a phone mid-draft never swaps containers and loses it.
  const [phone, setPhone] = React.useState(false);
  const guard = React.useRef<Guard>({
    busy: false,
    failed: false,
    draft: null,
  });
  const toggle = React.useCallback((next: boolean) => {
    if (!next && guard.current.busy) return;
    if (next) setPhone(window.matchMedia(phoneQuery).matches);
    else if (!guard.current.failed) guard.current.draft = null;
    setOpen(next);
  }, []);
  // Cancel is a choice to drop the draft; Escape and an outside click are not.
  const cancel = React.useCallback(() => {
    guard.current.failed = false;
    toggle(false);
  }, [toggle]);
  const close = React.useCallback(() => toggle(false), [toggle]);

  const pill = cn("fixed z-40 rounded-full shadow-md", corners[corner]);
  const form = (
    <Feedback
      onSubmit={(feedback) =>
        save?.({ ...feedback, page: window.location.pathname })
      }
      className={
        phone
          ? // In the sheet the card is the sheet itself, so its footer runs
            // edge to edge.
            "max-w-none rounded-none bg-transparent shadow-none ring-0"
          : "max-w-none shadow-md"
      }
    >
      <FeedbackTitle>What’s on your mind?</FeedbackTitle>
      <FeedbackChoices>
        {kinds.map((kind) => (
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
        required
        placeholder={([pick]) =>
          kinds.find((kind) => kind.value === pick?.value)?.prompt
        }
      />
      <FeedbackError />
      <Actions close={cancel} />
      <FeedbackThanks>Got it. Thanks for telling us.</FeedbackThanks>
      <CloseAfterThanks close={close} />
      <KeepDraft guard={guard} />
    </Feedback>
  );

  if (phone) {
    return (
      <Sheet open={open} onOpenChange={toggle}>
        <SheetTrigger asChild>
          <Button variant="outline" className={pill}>
            <MessageSquareText aria-hidden="true" />
            {label}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="gap-0 rounded-t-2xl pt-3 pb-[env(safe-area-inset-bottom)]"
          aria-describedby={undefined}
        >
          <SheetTitle className="sr-only">Send feedback</SheetTitle>
          {form}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={pill}>
          <MessageSquareText aria-hidden="true" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Send feedback"
        onKeyDown={trapTab}
        side="top"
        align={corner === "bottom-left" ? "start" : "end"}
        sideOffset={12}
        className="w-[min(21rem,calc(100vw-2rem))] border-0 bg-transparent p-0 shadow-none"
      >
        {form}
      </PopoverContent>
    </Popover>
  );
}
