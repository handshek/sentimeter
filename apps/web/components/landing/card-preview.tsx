"use client";

import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Flag,
  MessageSquareText,
  PencilLine,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  Feedback,
  FeedbackDescription,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackScale,
  FeedbackTitle,
} from "@workspace/widgets/feedback";
import { Survey, SurveyFooter, SurveyStep } from "@workspace/widgets/survey";
import { FeedbackForm } from "@workspace/widgets/blocks/feedback-form";
import { ResponseFeedback } from "@workspace/widgets/blocks/response-feedback";
import { cn } from "@workspace/ui/lib/utils";
import type { PreviewId } from "@/lib/directory";
import { ComposedEmojiFeedback } from "@/components/docs/emoji-feedback-example";

function Lines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {widths.map((width) => (
        <span key={width} className={cn("h-2 rounded-full bg-muted", width)} />
      ))}
    </div>
  );
}

function MiniApp({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-60 w-full overflow-hidden rounded-xl border bg-background p-5 text-left">
      {children}
    </div>
  );
}

function Pill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "ds-label inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-2 shadow-md",
        className,
      )}
    >
      <MessageSquareText aria-hidden="true" className="size-4" />
      Feedback
    </span>
  );
}

// Size stills to the card, which can be narrower in the docs directory.
const rating =
  "w-72 scale-85 @xs:w-[calc(100%-2rem)] @xs:max-w-84 @xs:scale-100";
const compact = "scale-85 @xs:scale-100";
const scene = "scale-60 @xs:scale-75 @min-[360px]:scale-85";

const previews: Record<PreviewId, { scale: string; node: ReactNode }> = {
  form: {
    scale: "scale-70 @xs:scale-80 sm:@xs:scale-90",
    node: <FeedbackForm defaultKind="bug" contact={false} className="w-84" />,
  },
  emoji: {
    scale: rating,
    node: <ComposedEmojiFeedback title="How was checkout?" />,
  },
  thumbs: {
    scale: compact,
    node: (
      <ComposedEmojiFeedback
        picker="thumbs"
        variant="inline"
        title="Was this helpful?"
      />
    ),
  },
  star: {
    scale: rating,
    node: <ComposedEmojiFeedback picker="stars" title="Rate your onboarding" />,
  },
  nps: {
    scale: rating,
    node: (
      <Feedback>
        <FeedbackTitle>Recommend us to a friend?</FeedbackTitle>
        <FeedbackScale />
        <FeedbackNote />
      </Feedback>
    ),
  },
  survey: {
    scale: rating,
    node: (
      <Survey>
        <SurveyStep>
          <FeedbackTitle>How likely are you to recommend Acme?</FeedbackTitle>
          <FeedbackScale />
        </SurveyStep>
        <SurveyStep />
        <SurveyStep />
        <SurveyFooter />
      </Survey>
    ),
  },
  response: {
    scale: compact,
    node: (
      <div className="flex w-72 flex-col gap-3 text-left">
        <p className="ds-body-sm self-end rounded-lg bg-muted px-3 py-2">
          How do I install it?
        </p>
        <Lines widths={["w-full", "w-11/12", "w-2/3"]} />
        <ResponseFeedback />
      </div>
    ),
  },
  toast: {
    scale: scene,
    node: (
      <MiniApp>
        <p className="ds-title">Settings</p>
        <div className="mt-3">
          <Lines widths={["w-40", "w-64", "w-52"]} />
        </div>
        <div className="ds-body-sm absolute right-4 bottom-4 left-10 flex items-center gap-2 rounded-xl border bg-card py-2 ps-4 pe-2 shadow-md">
          <span className="min-w-0 flex-1">Something not working?</span>
          <span className="ds-label rounded-lg border px-3 py-1.5">
            Tell us
          </span>
          <X aria-hidden="true" className="size-4 text-muted-foreground" />
        </div>
      </MiniApp>
    ),
  },
  selection: {
    scale: compact,
    node: (
      <div className="flex w-72 flex-col items-start gap-2 text-left">
        <div className="flex items-center gap-0.5 rounded-lg border bg-card p-1 shadow-md">
          <span className="ds-label inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5">
            <PencilLine aria-hidden="true" className="size-4" />
            Suggest edit
          </span>
          <span className="h-4 w-px bg-border" />
          <span className="ds-label inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5">
            <Flag aria-hidden="true" className="size-4" />
            Report
          </span>
        </div>
        <p className="ds-body text-muted-foreground">
          <mark className="rounded-sm bg-primary/20 text-foreground">
            Saves through your own handler.
          </mark>{" "}
          Without one, nothing is sent or stored.
        </p>
        <Lines widths={["w-full", "w-3/4"]} />
      </div>
    ),
  },
  "floating-feedback": {
    scale: scene,
    node: (
      <MiniApp>
        <p className="ds-title">Billing</p>
        <div className="mt-3">
          <Lines widths={["w-40", "w-64", "w-52"]} />
        </div>
        <p className="ds-body-sm mt-5 flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
          <CircleAlert aria-hidden="true" className="size-4 text-destructive" />
          Couldn’t save changes.
        </p>
        <Pill className="absolute right-4 bottom-4" />
      </MiniApp>
    ),
  },
  "report-problem": {
    scale: scene,
    node: (
      <MiniApp>
        <div className="flex items-center justify-between">
          <p className="ds-label">Acme</p>
          <span className="size-7 rounded-full bg-muted" />
        </div>
        <div className="absolute top-14 right-5 w-52 rounded-lg border bg-card p-1 shadow-md">
          {["Account", "Billing", "Report a problem", "Sign out"].map(
            (item) => (
              <p
                key={item}
                className={cn(
                  "ds-body-sm rounded-md px-3 py-2 text-muted-foreground",
                  item === "Report a problem" &&
                    "bg-accent font-medium text-foreground",
                )}
              >
                {item}
              </p>
            ),
          )}
        </div>
      </MiniApp>
    ),
  },
  "error-feedback": {
    scale: rating,
    node: (
      <div className="flex w-80 flex-col items-center gap-2 text-center">
        <TriangleAlert
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <p className="ds-title">Something broke on our side.</p>
        <p className="ds-body-sm text-muted-foreground">
          What were you trying to do?
        </p>
        <div className="mt-2 flex w-full items-center gap-2">
          <span className="ds-body-sm flex-1 rounded-lg border bg-card px-3 py-2 text-left text-muted-foreground">
            I was exporting my invoices…
          </span>
          <span className="ds-label rounded-lg bg-primary px-3 py-2 text-primary-foreground">
            Send
          </span>
        </div>
      </div>
    ),
  },
  "was-this-helpful": {
    scale: scene,
    node: (
      <div className="flex w-full flex-col gap-4 text-left">
        <p className="ds-label">Connect your backend</p>
        <Lines widths={["w-full", "w-11/12", "w-3/5"]} />
        <ComposedEmojiFeedback
          picker="thumbs"
          variant="inline"
          title="Was this helpful?"
        />
      </div>
    ),
  },
  "after-task-rating": {
    scale: scene,
    node: (
      <div className="flex w-full flex-col gap-3 text-left">
        <p className="ds-label flex items-center gap-2">
          <CircleCheck aria-hidden="true" className="size-4 text-primary" />
          Order placed
        </p>
        <ComposedEmojiFeedback title="How was checkout?" />
      </div>
    ),
  },
  "cancel-flow-survey": {
    scale: rating,
    node: (
      <Feedback className="text-left">
        <FeedbackTitle>Cancel your Pro plan?</FeedbackTitle>
        <FeedbackDescription>You’ll keep Pro until 30 Nov.</FeedbackDescription>
        <FeedbackOptions>
          <FeedbackOption value="too-expensive">Too expensive</FeedbackOption>
          <FeedbackOption value="not-working">
            Something didn’t work
          </FeedbackOption>
        </FeedbackOptions>
      </Feedback>
    ),
  },
};

/** A still, scaled render of the real component, sized to sit inside a card. */
export function CardPreview({ id }: { id: PreviewId }) {
  const { scale, node } = previews[id];
  return (
    <div
      aria-hidden="true"
      inert
      // Stills show controls in their ready state, not disabled and washed out.
      className="@container pointer-events-none flex h-full w-full items-center justify-center overflow-hidden select-none [&_button:disabled]:opacity-100"
    >
      <div
        className={cn("flex w-96 shrink-0 origin-center justify-center", scale)}
      >
        {node}
      </div>
    </div>
  );
}
