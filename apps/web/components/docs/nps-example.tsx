"use client";

import { useState } from "react";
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

function ScaleFormExample() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const score = new FormData(event.currentTarget).get("score");
        setSaved(score ? `score = "${score}"` : "No score picked");
      }}
    >
      <Label id="score">How likely are you to recommend Acme?</Label>
      <FeedbackScale name="score" aria-labelledby="score" />
      <Button type="submit">Send</Button>
      <p
        role="status"
        className="ds-caption min-h-4 font-mono text-muted-foreground"
      >
        {saved ? `FormData: ${saved}` : null}
      </p>
    </form>
  );
}

/** Renders one NPS docs example exactly as its code in lib/nps-docs.ts. */
export function NpsExample({
  id,
  onSubmit,
}: {
  id: string;
  onSubmit: () => Promise<void>;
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
      return <ScaleFormExample />;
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
