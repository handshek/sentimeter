"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Feedback,
  FeedbackDescription,
  FeedbackError,
  FeedbackChoice,
  FeedbackFaces,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackCancel,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackProps,
  type FeedbackState,
  type FeedbackSubmission,
} from "@workspace/widgets/feedback";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  pickerTitle,
  type FeedbackPicker,
  type PrimitiveVariant,
} from "@/lib/emoji-feedback-docs";

const pickers = {
  faces: FeedbackFaces,
  stars: FeedbackStars,
  thumbs: FeedbackThumbs,
} satisfies Record<FeedbackPicker, typeof FeedbackFaces>;

// Docs examples never send anything: a short wait shows the sending state.
const pretendToSave = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 700));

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

function NoteCount() {
  const { note } = useFeedback();
  return (
    <span className="me-auto text-xs text-muted-foreground tabular-nums">
      {note.length}/500
    </span>
  );
}

function StateReporter({
  onStateChange,
}: {
  onStateChange?: (state: FeedbackState) => void;
}) {
  const { state } = useFeedback();
  // Report only when the state changes: hosts often pass a new callback each
  // render, and depending on it would loop through their own updates.
  const latest = useRef(onStateChange);
  useEffect(() => {
    latest.current = onStateChange;
  });
  useEffect(() => latest.current?.(state), [state]);
  return null;
}

function StarsFormExample() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const rating = new FormData(event.currentTarget).get("rating");
        setSaved(rating ? `rating = "${rating}"` : "No star picked");
      }}
    >
      <Label id="rating">Rate your onboarding</Label>
      <FeedbackStars name="rating" aria-labelledby="rating" />
      <Button type="submit">Finish setup</Button>
      <p
        role="status"
        className="ds-caption min-h-4 font-mono text-muted-foreground"
      >
        {saved ? `FormData: ${saved}` : null}
      </p>
    </form>
  );
}

function FormExample() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const experience = new FormData(event.currentTarget).get("experience");
        setSaved(
          experience ? `experience = "${experience}"` : "No face picked",
        );
      }}
    >
      <Label id="experience">How was Acme overall?</Label>
      <FeedbackFaces name="experience" aria-labelledby="experience" />
      <Textarea name="reason" placeholder="What could we have done better?" />
      <Button type="submit" variant="destructive">
        Cancel subscription
      </Button>
      <p
        role="status"
        className="ds-caption min-h-4 font-mono text-muted-foreground"
      >
        {saved ? `FormData: ${saved}` : null}
      </p>
    </form>
  );
}

/** Renders one docs example exactly as its code in lib/emoji-feedback-docs.ts. */
export function EmojiFeedbackExample({
  id,
  variant = "card",
  picker = "faces",
  onStateChange,
}: {
  id: string;
  variant?: PrimitiveVariant;
  picker?: FeedbackPicker;
  onStateChange?: (state: FeedbackState) => void;
}) {
  const Picker = pickers[picker];
  const failedOnce = useRef(false);
  const report = <StateReporter onStateChange={onStateChange} />;
  const widget = (
    children: ReactNode,
    props: Pick<FeedbackProps, "submitOnPick" | "drawer"> = {},
  ) => (
    <Feedback variant={variant} onSubmit={pretendToSave} {...props}>
      {report}
      {children}
    </Feedback>
  );

  switch (id) {
    case "description":
      return widget(
        <>
          <FeedbackTitle>Please leave feedback</FeedbackTitle>
          <FeedbackDescription>
            Ten seconds, and we read every note.
          </FeedbackDescription>
          <FeedbackFaces />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "drawer":
      return widget(
        <>
          <FeedbackTitle>How was this page?</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
        { drawer: "always" },
      );
    case "negative":
      return widget(
        <>
          <FeedbackTitle>How was checkout?</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote when="negative" placeholder="What went wrong?" />
          <Actions />
        </>,
      );
    case "required":
      return widget(
        <>
          <FeedbackTitle>How was the export?</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote required placeholder="What should we fix?" />
          <Actions />
        </>,
      );
    case "faces-only":
      return (
        <Feedback variant="inline" submitOnPick onSubmit={pretendToSave}>
          {report}
          <FeedbackTitle>Rate this answer</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackError />
          <FeedbackThanks>Thanks!</FeedbackThanks>
        </Feedback>
      );
    case "emoji":
      return widget(
        <>
          <FeedbackTitle>How was this page?</FeedbackTitle>
          <FeedbackFaces variant="emoji" />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "custom-faces":
      return widget(
        <>
          <FeedbackTitle>How did the setup go?</FeedbackTitle>
          <FeedbackFaces>
            <FeedbackChoice value={1} label="Broken">
              😡
            </FeedbackChoice>
            <FeedbackChoice value={3} label="Confusing">
              🤔
            </FeedbackChoice>
            <FeedbackChoice value={5} label="Smooth">
              😍
            </FeedbackChoice>
          </FeedbackFaces>
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "custom-part":
      return widget(
        <>
          <FeedbackTitle>How was this page?</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote maxLength={500} placeholder="Tell us more (optional)" />
          <FeedbackError />
          <FeedbackFooter>
            <NoteCount />
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </>,
      );
    case "error":
      return (
        <Feedback
          variant={variant}
          onSubmit={async () => {
            await pretendToSave();
            if (!failedOnce.current) {
              failedOnce.current = true;
              throw new Error(
                "Couldn’t reach the server. Check your connection and try again.",
              );
            }
          }}
        >
          {report}
          <FeedbackTitle>How was this page?</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <FeedbackError>
            {(error) =>
              error instanceof Error ? error.message : "Couldn’t send."
            }
          </FeedbackError>
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      );
    case "form":
      return <FormExample />;
    case "stars-negative":
      return widget(
        <>
          <FeedbackTitle>How was checkout?</FeedbackTitle>
          <FeedbackStars />
          <FeedbackNote when="negative" placeholder="What went wrong?" />
          <Actions />
        </>,
      );
    case "stars-on-pick":
    case "thumbs-on-pick":
      return (
        <Feedback variant="inline" submitOnPick onSubmit={pretendToSave}>
          {report}
          <FeedbackTitle>
            {id === "stars-on-pick" ? "Rate this answer" : "Was this helpful?"}
          </FeedbackTitle>
          {id === "stars-on-pick" ? <FeedbackStars /> : <FeedbackThumbs />}
          <FeedbackError />
          <FeedbackThanks>Thanks!</FeedbackThanks>
        </Feedback>
      );
    case "stars-form":
      return <StarsFormExample />;
    case "thumbs-negative":
      return widget(
        <>
          <FeedbackTitle>Did this answer your question?</FeedbackTitle>
          <FeedbackThumbs />
          <FeedbackNote when="negative" placeholder="What was missing?" />
          <Actions />
        </>,
      );
    case "thumbs-words":
      return widget(
        <>
          <FeedbackTitle>Was this helpful?</FeedbackTitle>
          <FeedbackThumbs>
            <FeedbackChoice value={1}>Yes</FeedbackChoice>
            <FeedbackChoice value={2}>No</FeedbackChoice>
          </FeedbackThumbs>
          <FeedbackNote when="negative" placeholder="What was missing?" />
          <Actions />
        </>,
      );
    case "thumbs-custom":
      return widget(
        <>
          <FeedbackTitle>How was the movie?</FeedbackTitle>
          <FeedbackThumbs>
            <FeedbackChoice value={1} label="Fresh">
              🍌
            </FeedbackChoice>
            <FeedbackChoice value={2} label="Rotten">
              🍅
            </FeedbackChoice>
          </FeedbackThumbs>
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    default:
      return widget(
        <>
          <FeedbackTitle>{pickerTitle[picker][variant]}</FeedbackTitle>
          <Picker />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
  }
}

/** The full widget with a site-chosen title, for specimens and marketing. */
export function ComposedEmojiFeedback({
  title,
  description,
  variant = "card",
  noteWhen = "picked",
  submitOnPick = false,
  picker = "faces",
  faces,
  className,
  disabled,
  onSubmit = pretendToSave,
  onValueChange,
  onStateChange,
  thanks,
}: {
  title: ReactNode;
  description?: ReactNode;
  variant?: PrimitiveVariant;
  noteWhen?: "picked" | "negative" | "always";
  /** Sends each pick at once, with no note or footer. */
  submitOnPick?: boolean;
  picker?: FeedbackPicker;
  faces?: ReactNode;
  className?: string;
  disabled?: boolean;
  onSubmit?: (feedback: FeedbackSubmission) => void | Promise<void>;
  onValueChange?: (value: number | null) => void;
  onStateChange?: (state: FeedbackState) => void;
  thanks?: ReactNode;
}) {
  const Picker = pickers[picker];
  return (
    <Feedback
      variant={variant}
      onSubmit={onSubmit}
      submitOnPick={submitOnPick}
      onValueChange={onValueChange}
      disabled={disabled}
      className={className}
    >
      {onStateChange ? <StateReporter onStateChange={onStateChange} /> : null}
      <FeedbackTitle>{title}</FeedbackTitle>
      {description ? (
        <FeedbackDescription>{description}</FeedbackDescription>
      ) : null}
      <Picker>{faces}</Picker>
      <FeedbackNote when={noteWhen} placeholder="Tell us more (optional)" />
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks>{thanks}</FeedbackThanks>
    </Feedback>
  );
}
