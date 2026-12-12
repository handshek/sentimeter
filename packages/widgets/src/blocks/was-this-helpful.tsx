"use client";

import {
  Feedback,
  FeedbackCancel,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackThumbs,
  FeedbackTitle,
  type FeedbackProps,
} from "../feedback";

export type WasThisHelpfulProps = Pick<FeedbackProps, "onSubmit"> & {
  question?: string;
};

export function WasThisHelpful({
  onSubmit,
  question = "Was this helpful?",
}: WasThisHelpfulProps) {
  return (
    <div className="mt-10 border-t pt-6">
      <Feedback variant="inline" onSubmit={onSubmit}>
        <FeedbackTitle>{question}</FeedbackTitle>
        <FeedbackThumbs />
        <FeedbackNote when="negative" placeholder="What was missing?" />
        <FeedbackError />
        <FeedbackFooter>
          <FeedbackCancel />
          <FeedbackSend />
        </FeedbackFooter>
        <FeedbackThanks />
      </Feedback>
    </div>
  );
}
