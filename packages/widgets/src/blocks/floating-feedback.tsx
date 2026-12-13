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
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackSubmission,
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
  const toggle = React.useCallback((next: boolean) => {
    if (next) setPhone(window.matchMedia(phoneQuery).matches);
    setOpen(next);
  }, []);
  const close = React.useCallback(() => toggle(false), [toggle]);

  const trigger = (
    <Button
      variant="outline"
      className={cn("fixed z-40 rounded-full shadow-md", corners[corner])}
    >
      <MessageSquareText aria-hidden="true" />
      {label}
    </Button>
  );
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
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks>Got it. Thanks for telling us.</FeedbackThanks>
      <CloseAfterThanks close={close} />
    </Feedback>
  );

  if (phone) {
    return (
      <Sheet open={open} onOpenChange={toggle}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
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
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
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
