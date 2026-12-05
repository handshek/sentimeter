"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  EmojiFeedback,
  EmojiFeedbackDescription,
  EmojiFeedbackError,
  EmojiFeedbackFace,
  EmojiFeedbackFaces,
  EmojiFeedbackFooter,
  EmojiFeedbackNote,
  EmojiFeedbackSend,
  EmojiFeedbackCancel,
  EmojiFeedbackThanks,
  EmojiFeedbackTitle,
  useEmojiFeedback,
  type EmojiFeedbackState,
} from "@workspace/widgets";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import type { PrimitiveVariant } from "@/lib/emoji-feedback-docs";

// Docs examples never send anything: a short wait shows the sending state.
const pretendToSave = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 700));

function Actions() {
  return (
    <>
      <EmojiFeedbackError />
      <EmojiFeedbackFooter>
        <EmojiFeedbackCancel />
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </>
  );
}

function NoteCount() {
  const { note } = useEmojiFeedback();
  return (
    <span className="me-auto text-xs text-muted-foreground tabular-nums">
      {note.length}/500
    </span>
  );
}

function StateReporter({
  onStateChange,
}: {
  onStateChange?: (state: EmojiFeedbackState) => void;
}) {
  const { state } = useEmojiFeedback();
  // Report only when the state changes: hosts often pass a new callback each
  // render, and depending on it would loop through their own updates.
  const latest = useRef(onStateChange);
  useEffect(() => {
    latest.current = onStateChange;
  });
  useEffect(() => latest.current?.(state), [state]);
  return null;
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
      <EmojiFeedbackFaces name="experience" aria-labelledby="experience" />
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
  onStateChange,
}: {
  id: string;
  variant?: PrimitiveVariant;
  onStateChange?: (state: EmojiFeedbackState) => void;
}) {
  const failedOnce = useRef(false);
  const report = <StateReporter onStateChange={onStateChange} />;
  const widget = (
    children: ReactNode,
    props: { submitOnPick?: boolean } = {},
  ) => (
    <EmojiFeedback variant={variant} onSubmit={pretendToSave} {...props}>
      {report}
      {children}
    </EmojiFeedback>
  );

  switch (id) {
    case "description":
      return widget(
        <>
          <EmojiFeedbackTitle>Please leave feedback</EmojiFeedbackTitle>
          <EmojiFeedbackDescription>
            Ten seconds, and we read every note.
          </EmojiFeedbackDescription>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "negative":
      return widget(
        <>
          <EmojiFeedbackTitle>How was checkout?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote when="negative" placeholder="What went wrong?" />
          <Actions />
        </>,
      );
    case "required":
      return widget(
        <>
          <EmojiFeedbackTitle>How was the export?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote required placeholder="What should we fix?" />
          <Actions />
        </>,
      );
    case "faces-only":
      return (
        <EmojiFeedback variant="inline" submitOnPick onSubmit={pretendToSave}>
          {report}
          <EmojiFeedbackTitle>Rate this answer</EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackError />
          <EmojiFeedbackThanks>Thanks!</EmojiFeedbackThanks>
        </EmojiFeedback>
      );
    case "emoji":
      return widget(
        <>
          <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces variant="emoji" />
          <EmojiFeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "custom-faces":
      return widget(
        <>
          <EmojiFeedbackTitle>How did the setup go?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces>
            <EmojiFeedbackFace value={1} label="Broken">
              😡
            </EmojiFeedbackFace>
            <EmojiFeedbackFace value={3} label="Confusing">
              🤔
            </EmojiFeedbackFace>
            <EmojiFeedbackFace value={5} label="Smooth">
              😍
            </EmojiFeedbackFace>
          </EmojiFeedbackFaces>
          <EmojiFeedbackNote placeholder="Tell us more (optional)" />
          <Actions />
        </>,
      );
    case "custom-part":
      return widget(
        <>
          <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote
            maxLength={500}
            placeholder="Tell us more (optional)"
          />
          <EmojiFeedbackError />
          <EmojiFeedbackFooter>
            <NoteCount />
            <EmojiFeedbackCancel />
            <EmojiFeedbackSend />
          </EmojiFeedbackFooter>
          <EmojiFeedbackThanks />
        </>,
      );
    case "error":
      return (
        <EmojiFeedback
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
          <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote placeholder="Tell us more (optional)" />
          <EmojiFeedbackError>
            {(error) =>
              error instanceof Error ? error.message : "Couldn’t send."
            }
          </EmojiFeedbackError>
          <EmojiFeedbackFooter>
            <EmojiFeedbackCancel />
            <EmojiFeedbackSend />
          </EmojiFeedbackFooter>
          <EmojiFeedbackThanks />
        </EmojiFeedback>
      );
    case "form":
      return <FormExample />;
    default:
      return widget(
        <>
          <EmojiFeedbackTitle>
            {variant === "inline" ? "Was this helpful?" : "How was this page?"}
          </EmojiFeedbackTitle>
          <EmojiFeedbackFaces />
          <EmojiFeedbackNote placeholder="Tell us more (optional)" />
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
  faces?: ReactNode;
  className?: string;
  disabled?: boolean;
  onSubmit?: (feedback: {
    rating: number;
    note: string;
  }) => void | Promise<void>;
  onValueChange?: (value: number | null) => void;
  onStateChange?: (state: EmojiFeedbackState) => void;
  thanks?: ReactNode;
}) {
  return (
    <EmojiFeedback
      variant={variant}
      onSubmit={onSubmit}
      submitOnPick={submitOnPick}
      onValueChange={onValueChange}
      disabled={disabled}
      className={className}
    >
      {onStateChange ? <StateReporter onStateChange={onStateChange} /> : null}
      <EmojiFeedbackTitle>{title}</EmojiFeedbackTitle>
      {description ? (
        <EmojiFeedbackDescription>{description}</EmojiFeedbackDescription>
      ) : null}
      <EmojiFeedbackFaces>{faces}</EmojiFeedbackFaces>
      <EmojiFeedbackNote
        when={noteWhen}
        placeholder="Tell us more (optional)"
      />
      <EmojiFeedbackError />
      <EmojiFeedbackFooter>
        <EmojiFeedbackCancel />
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks>{thanks}</EmojiFeedbackThanks>
    </EmojiFeedback>
  );
}
