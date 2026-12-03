"use client";

import * as React from "react";
import {
  feedbackStyles,
  FeedbackWidget,
  FeedbackTitle,
  FeedbackDescription,
  FeedbackRating,
  FeedbackResponse,
  FeedbackInput,
  FeedbackFooter,
  type WidgetCallbacks,
  type WidgetLayout,
  type WidgetFollowUp,
  type RatingPayload,
  type WidgetSubmit,
  type WidgetSize,
  type FeedbackStyle,
  type NpsAnswer,
} from "./feedback-system";

// Once an answer is chosen, the line under the question names its scores.
const NPS_HINTS: Record<NpsAnswer, string> = {
  "Not likely": "How unlikely, from 0 to 6?",
  Maybe: "7 or 8?",
  "Very likely": "9 or 10?",
};

const DEFAULTS = {
  location: "/",
  title: "How likely are you to recommend us?",
  followUp: "negative",
  submitLabel: "Send",
  size: "default" as const,
} as const;

export type NpsScoreProps = {
  location?: string;
  disabled?: boolean;
  className?: string;
  style?: FeedbackStyle;
  title?: React.ReactNode;
  description?: React.ReactNode;
  followUp?: WidgetFollowUp;
  submitLabel?: string;
  thankYouMessage?: React.ReactNode;
  /** A quieter line under the thank-you in the stacked card. */
  thankYouDescription?: React.ReactNode;
  size?: WidgetSize;
  closeButton?: boolean;
  submit?: WidgetSubmit<RatingPayload>;
  /** `stacked` (default) is the card; `inline` is a one-line bar. */
  layout?: WidgetLayout;
  /** Shows Cancel, which clears an unsent choice. Defaults to true. */
  showCancel?: boolean;
  cancelLabel?: string;
} & WidgetCallbacks<RatingPayload>;

export function NpsScore({
  location = DEFAULTS.location,
  disabled,
  className,
  style,
  title = DEFAULTS.title,
  description,
  followUp = DEFAULTS.followUp,
  submitLabel,
  thankYouMessage,
  thankYouDescription,
  size = DEFAULTS.size,
  closeButton = false,
  submit,
  layout = "stacked",
  showCancel = true,
  cancelLabel,
  ...callbacks
}: NpsScoreProps) {
  const inline = layout === "inline";
  const [answer, setAnswer] = React.useState<NpsAnswer | null>(null);
  const rating = (
    <FeedbackRating
      variant="nps"
      onAnswerChange={setAnswer}
      confirmLabel={submitLabel ?? DEFAULTS.submitLabel}
    />
  );
  const shownDescription = description ?? (answer ? NPS_HINTS[answer] : null);
  const footer = (
    <FeedbackFooter
      submitLabel={submitLabel ?? DEFAULTS.submitLabel}
      cancelLabel={cancelLabel}
      showCancel={showCancel}
      thankYouMessage={thankYouMessage}
      thankYouDescription={thankYouDescription}
    />
  );

  return (
    <FeedbackWidget
      location={location}
      widgetType="nps"
      disabled={disabled}
      size={size}
      closeButton={closeButton}
      className={inline ? `w-full ${className ?? ""}` : className}
      style={style}
      followUp={followUp}
      submit={submit}
      layout={layout}
      {...callbacks}
    >
      {inline ? (
        <>
          <div data-slot="feedback-bar" className={feedbackStyles.bar}>
            {title ? <FeedbackTitle>{title}</FeedbackTitle> : null}
            {rating}
          </div>
          <FeedbackInput placeholder="What would make it better?" />
          {footer}
        </>
      ) : (
        <>
          {title || shownDescription ? (
            <div data-slot="feedback-header" className={feedbackStyles.header}>
              {title ? <FeedbackTitle>{title}</FeedbackTitle> : null}
              {shownDescription ? (
                <FeedbackDescription>{shownDescription}</FeedbackDescription>
              ) : null}
            </div>
          ) : null}
          <FeedbackResponse>
            {rating}
            <FeedbackInput placeholder="What would make it better?" />
          </FeedbackResponse>
          {footer}
        </>
      )}
    </FeedbackWidget>
  );
}
