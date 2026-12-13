"use client";

import { CircleCheck } from "lucide-react";
import {
  Feedback,
  FeedbackFaces,
  FeedbackFooter,
  FeedbackNote,
  FeedbackError,
  FeedbackSend,
  FeedbackCancel,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackProps,
} from "../feedback";

export type AfterTaskRatingProps = Pick<FeedbackProps, "onSubmit"> & {
  done?: string;
  question?: string;
};

export function AfterTaskRating({
  onSubmit,
  done = "Order placed",
  question = "How was checkout?",
}: AfterTaskRatingProps) {
  return (
    <section className="flex w-full max-w-sm flex-col gap-3">
      {/* Inset to the card's 12px edge, so the line and the card start
          together. */}
      <p className="flex items-center gap-2 px-3 text-sm font-medium">
        <CircleCheck aria-hidden="true" className="size-4 text-primary" />
        {done}
      </p>
      <Feedback onSubmit={onSubmit}>
        <FeedbackTitle>{question}</FeedbackTitle>
        <FeedbackFaces />
        <FeedbackNote when="negative" placeholder="What went wrong?" />
        <FeedbackError />
        <FeedbackFooter>
          <FeedbackCancel />
          <FeedbackSend />
        </FeedbackFooter>
        <FeedbackThanks />
      </Feedback>
    </section>
  );
}
