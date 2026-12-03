"use client";

import { CircleCheck } from "lucide-react";
import {
  EmojiFeedback,
  EmojiFeedbackFaces,
  EmojiFeedbackFooter,
  EmojiFeedbackNote,
  EmojiFeedbackError,
  EmojiFeedbackSend,
  EmojiFeedbackCancel,
  EmojiFeedbackThanks,
  EmojiFeedbackTitle,
  type EmojiFeedbackProps,
} from "../emoji-feedback";

export type AfterTaskRatingProps = Pick<EmojiFeedbackProps, "onSubmit"> & {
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
      <p className="flex items-center gap-2 text-sm font-medium">
        <CircleCheck aria-hidden="true" className="size-4 text-primary" />
        {done}
      </p>
      <EmojiFeedback onSubmit={onSubmit}>
        <EmojiFeedbackTitle>{question}</EmojiFeedbackTitle>
        <EmojiFeedbackFaces />
        <EmojiFeedbackNote when="negative" placeholder="What went wrong?" />
        <EmojiFeedbackError />
        <EmojiFeedbackFooter>
          <EmojiFeedbackCancel />
          <EmojiFeedbackSend />
        </EmojiFeedbackFooter>
        <EmojiFeedbackThanks />
      </EmojiFeedback>
    </section>
  );
}
