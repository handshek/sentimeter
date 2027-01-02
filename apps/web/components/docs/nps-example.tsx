"use client";

import { DemoForm } from "./demo-payload";
import {
  Feedback,
  FeedbackCancel,
  FeedbackDescription,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackScale,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackSubmission,
} from "@workspace/widgets/feedback";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { npsNotePrompt, npsTitle } from "@/lib/nps-docs";

function Actions() {
  return (
    <>
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </>
  );
}

/** Renders one NPS docs example exactly as its code in lib/nps-docs.ts. */
export function NpsExample({
  id,
  onSubmit,
  onSaved,
}: {
  id: string;
  onSaved?: (payload: object) => void;
  onSubmit: (payload: FeedbackSubmission) => Promise<void>;
}) {
  const prompt = ([choice]: { value: unknown }[]) =>
    npsNotePrompt(choice?.value);
  switch (id) {
    case "nps-negative":
      return (
        <Feedback onSubmit={onSubmit}>
          <FeedbackTitle>{npsTitle}</FeedbackTitle>
          <FeedbackScale />
          <FeedbackNote
            when="negative"
            placeholder="What would make it a 10?"
          />
          <Actions />
        </Feedback>
      );
    case "nps-on-pick":
      return (
        <Feedback submitOnPick onSubmit={onSubmit}>
          <FeedbackTitle>{npsTitle}</FeedbackTitle>
          <FeedbackScale />
          <FeedbackError />
          <FeedbackThanks>Thanks!</FeedbackThanks>
        </Feedback>
      );
    case "nps-labels":
      return (
        <Feedback onSubmit={onSubmit}>
          <FeedbackTitle>
            How likely are you to recommend Acme to a teammate?
          </FeedbackTitle>
          <FeedbackDescription>Think of the last month.</FeedbackDescription>
          <FeedbackScale lowLabel="Not at all" highLabel="Extremely likely" />
          <FeedbackNote placeholder={prompt} />
          <Actions />
        </Feedback>
      );
    case "nps-form":
      return (
        <DemoForm field="score" empty="No score picked" onSaved={onSaved}>
          <Label id="score">How likely are you to recommend Acme?</Label>
          <FeedbackScale name="score" aria-labelledby="score" />
          <Button type="submit">Send</Button>
        </DemoForm>
      );
    default:
      return (
        <Feedback onSubmit={onSubmit}>
          <FeedbackTitle>{npsTitle}</FeedbackTitle>
          <FeedbackScale />
          <FeedbackNote placeholder={prompt} />
          <Actions />
        </Feedback>
      );
  }
}
