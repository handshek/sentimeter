"use client";

import { CheckIcon, CopyIcon, GiftIcon } from "lucide-react";
import {
  Feedback,
  FeedbackCancel,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackDescription,
  FeedbackError,
  FeedbackFaces,
  FeedbackFooter,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackScale,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackSubmission,
} from "@workspace/widgets/feedback";
import {
  Survey,
  SurveyFooter,
  SurveyIntro,
  SurveyStep,
  SurveyThanks,
  type SurveyAnswer,
} from "@workspace/widgets/survey";
import { Button } from "@workspace/ui/components/button";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

const REWARD_CODE = "THANKS20";

// A reward is a block the host writes inside SurveyThanks, not a survey part.
function Reward() {
  const { status, copy } = useCopyFeedback(REWARD_CODE);
  const copied = status === "copied";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 pt-3 text-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-foreground/5">
          <GiftIcon aria-hidden="true" className="size-4.5" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Thanks for answering</p>
          <p className="ds-body-sm text-pretty text-muted-foreground">
            Here’s 20% off your next month. The code works until Jan 31.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-input bg-muted/40 py-1 ps-3 pe-1">
        <span className="font-mono text-sm font-medium tracking-wide">
          {REWARD_CODE}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => void copy()}
        >
          {copied ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <CopyIcon aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <Button type="button" className="w-full">
        Claim 20% off
      </Button>
    </div>
  );
}

function OnboardingSteps({
  onSubmit,
}: {
  onSubmit: (payload: SurveyAnswer[]) => Promise<void>;
}) {
  return (
    <Survey onSubmit={onSubmit}>
      <SurveyIntro>
        <FeedbackTitle>Got two minutes?</FeedbackTitle>
        <FeedbackDescription>
          Four quick questions about your first week with Acme. Your answers
          shape what we fix next.
        </FeedbackDescription>
      </SurveyIntro>
      <SurveyStep>
        <FeedbackTitle>How was setting up your first project?</FeedbackTitle>
        <FeedbackFaces />
      </SurveyStep>
      <SurveyStep>
        <FeedbackTitle>How likely are you to recommend Acme?</FeedbackTitle>
        <FeedbackScale />
      </SurveyStep>
      <SurveyStep>
        <FeedbackTitle>Which parts do you use?</FeedbackTitle>
        <FeedbackDescription>Pick all that apply.</FeedbackDescription>
        <FeedbackOptions multiple>
          <FeedbackOption value="dashboard">Dashboard</FeedbackOption>
          <FeedbackOption value="reports">Reports</FeedbackOption>
          <FeedbackOption value="exports">Exports</FeedbackOption>
          <FeedbackOption value="api">API</FeedbackOption>
        </FeedbackOptions>
      </SurveyStep>
      <SurveyStep optional>
        <FeedbackTitle>Anything else on your mind?</FeedbackTitle>
        <FeedbackDescription>Optional.</FeedbackDescription>
        <FeedbackChoices>
          <FeedbackChoice value="bug" label="Bug">
            Bug
          </FeedbackChoice>
          <FeedbackChoice value="idea" label="Idea">
            Idea
          </FeedbackChoice>
          <FeedbackChoice value="other" label="Other">
            Other
          </FeedbackChoice>
        </FeedbackChoices>
        <FeedbackNote when="always" placeholder="Tell us more (optional)" />
      </SurveyStep>
      <SurveyFooter />
      <SurveyThanks />
    </Survey>
  );
}

/** Renders one Survey docs example exactly as its code in lib/survey-docs.ts. */
export function SurveyExample({
  id,
  onSubmit,
}: {
  id: string;
  onSubmit: (payload: FeedbackSubmission | SurveyAnswer[]) => Promise<void>;
}) {
  switch (id) {
    case "survey-reasons":
      return (
        <Feedback onSubmit={onSubmit}>
          <FeedbackTitle>Why are you leaving?</FeedbackTitle>
          <FeedbackDescription>One click helps us improve.</FeedbackDescription>
          <FeedbackOptions>
            <FeedbackOption
              value="too-expensive"
              notePlaceholder="What would make it worth the price?"
            >
              Too expensive
            </FeedbackOption>
            <FeedbackOption
              value="not-working"
              notePlaceholder="What didn’t work?"
            >
              Something didn’t work
            </FeedbackOption>
            <FeedbackOption
              value="missing-feature"
              notePlaceholder="What’s missing?"
            >
              Missing a feature I need
            </FeedbackOption>
            <FeedbackOption
              value="switching"
              notePlaceholder="What are you switching to?"
            >
              Switching to another tool
            </FeedbackOption>
            <FeedbackOption value="other">Other</FeedbackOption>
          </FeedbackOptions>
          <FeedbackNote placeholder="Tell us more (optional)" />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      );
    case "survey-reward":
      return (
        <Survey onSubmit={onSubmit}>
          <SurveyIntro>
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <GiftIcon aria-hidden="true" className="size-4.5" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  Get 20% off your next month
                </p>
                <p className="ds-body-sm text-pretty text-muted-foreground">
                  Answer two questions about your first week. It takes under a
                  minute.
                </p>
              </div>
            </div>
          </SurveyIntro>
          <SurveyStep>
            <FeedbackTitle>How was your first week with Acme?</FeedbackTitle>
            <FeedbackFaces />
          </SurveyStep>
          <SurveyStep>
            <FeedbackTitle>How likely are you to recommend Acme?</FeedbackTitle>
            <FeedbackScale />
          </SurveyStep>
          <SurveyFooter />
          <SurveyThanks>
            <Reward />
          </SurveyThanks>
        </Survey>
      );
    case "survey-landing":
      return (
        <section className="flex w-full flex-col items-center gap-6 px-6 py-4 text-center">
          <div className="flex flex-col gap-2">
            <h2 className="ds-section-title">Help shape Acme</h2>
            <p className="ds-body text-muted-foreground">
              Two questions, under a minute.
            </p>
          </div>
          <Survey className="text-start" onSubmit={onSubmit}>
            <SurveyStep>
              <FeedbackTitle>What brought you here today?</FeedbackTitle>
              <FeedbackOptions>
                <FeedbackOption value="evaluating">
                  Evaluating tools for my team
                </FeedbackOption>
                <FeedbackOption value="curious">Just curious</FeedbackOption>
                <FeedbackOption value="customer">
                  I already use Acme
                </FeedbackOption>
              </FeedbackOptions>
            </SurveyStep>
            <SurveyStep optional>
              <FeedbackTitle>How clear is this page?</FeedbackTitle>
              <FeedbackDescription>Optional.</FeedbackDescription>
              <FeedbackFaces />
              <FeedbackNote when="negative" placeholder="What was unclear?" />
            </SurveyStep>
            <SurveyFooter />
            <SurveyThanks />
          </Survey>
        </section>
      );
    default:
      return <OnboardingSteps onSubmit={onSubmit} />;
  }
}
