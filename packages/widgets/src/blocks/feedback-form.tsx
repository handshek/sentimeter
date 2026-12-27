"use client";

import * as React from "react";
import { Bug, Lightbulb, MessageCircle, UserRound, X } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { cn } from "@workspace/ui/lib/utils";
import {
  Feedback,
  FeedbackCancel,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackSubmission,
} from "../feedback";

const KINDS = [
  {
    value: "bug",
    label: "Bug",
    tone: "negative",
    icon: Bug,
    prompt: "What happened, and what did you expect?",
  },
  {
    value: "idea",
    label: "Idea",
    tone: "neutral",
    icon: Lightbulb,
    prompt: "What would make it better?",
  },
  {
    value: "other",
    label: "Other",
    tone: "neutral",
    icon: MessageCircle,
    prompt: "What’s on your mind?",
  },
] as const;

export type FeedbackFormKind = (typeof KINDS)[number]["value"];

/** The signed-in person, so the form doesn't ask who they are. */
export type FeedbackFormUser = { name?: string; email?: string };

/** Name and email are empty when the person left them out. */
export type FeedbackFormSubmission = FeedbackSubmission & {
  name: string;
  email: string;
};

export type FeedbackFormProps = {
  title?: React.ReactNode;
  /** Replaces the note's prompt, which otherwise follows the pick. */
  placeholder?: string;
  /** The kind picked when the form opens. */
  defaultKind?: FeedbackFormKind;
  /**
   * Replaces the Name and Email fields with a "Sending as" line, and sends
   * these instead.
   */
  user?: FeedbackFormUser;
  /** Pass false to leave out Name and Email, as a short report should. */
  contact?: boolean;
  /**
   * Saves `{ value, label, note, name, email }`: value is "bug", "idea" or
   * "other". Throw to show the error and Retry. Without it, nothing is sent or
   * stored.
   */
  onSubmit?: (feedback: FeedbackFormSubmission) => void | Promise<void>;
  /** Shows a close button in the corner, for a popover, dialog or toast. */
  onClose?: () => void;
  thanks?: React.ReactNode;
  /** Focuses the note when the card appears, as a toast or dialog opening it should. */
  autoFocus?: boolean;
  disabled?: boolean;
  className?: string;
};

// The close button can't go while a report is sending, or its failure could
// not be retried.
function CloseButton({ close }: { close: () => void }) {
  const { state } = useFeedback();
  const sending = state === "sending";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Close feedback"
      aria-disabled={sending || undefined}
      onClick={() => {
        if (!sending) close();
      }}
      className="absolute top-1 end-1 text-muted-foreground hover:text-foreground aria-disabled:opacity-50"
    >
      <X aria-hidden="true" />
    </Button>
  );
}

type FieldProps = React.ComponentProps<typeof Input> & {
  label: string;
  hint: string;
};

// Same edge, surface and inset as the note above, so the typed text in every
// field starts on one line.
function Field({ label, hint, className, ...props }: FieldProps) {
  const id = React.useId();
  return (
    <div
      data-slot="feedback-form-field"
      className="flex min-w-0 flex-col gap-1.5"
    >
      <Label
        htmlFor={id}
        className="min-w-0 items-baseline gap-1.5 text-[0.8125rem] leading-[1.125rem]"
      >
        {label}
        <span className="truncate font-normal text-muted-foreground">
          {hint}
        </span>
      </Label>
      <Input
        id={id}
        dir="auto"
        className={cn(
          // Focus matches the note above, not the host's other fields.
          "border-input bg-card px-2.5 shadow-none read-only:opacity-60 focus-visible:border-(--feedback-focus) focus-visible:ring-(--feedback-tint) dark:bg-background",
          className,
        )}
        {...props}
      />
    </div>
  );
}

type WhoProps = {
  user?: FeedbackFormUser;
  name: string;
  email: string;
  setName: (name: string) => void;
  setEmail: (email: string) => void;
};

function Who({ user, name, email, setName, setEmail }: WhoProps) {
  const { state } = useFeedback();
  if (state === "sent") return null;

  if (user) {
    return (
      <div
        data-slot="feedback-form-user"
        className="flex min-w-0 items-center gap-2.5 rounded-lg bg-muted/60 px-2.5 py-2"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground ring-1 ring-foreground/8 dark:bg-background">
          <UserRound aria-hidden="true" className="size-3.5" />
        </span>
        <p className="flex min-w-0 flex-col text-[0.8125rem] leading-[1.125rem]">
          <span className="truncate font-medium">
            Sending as {user.name ?? user.email}
          </span>
          {user.name && user.email ? (
            <span className="truncate text-muted-foreground">{user.email}</span>
          ) : null}
        </p>
      </div>
    );
  }

  const sending = state === "sending";
  return (
    <div className="flex min-w-0 flex-col gap-3 pt-1">
      <Field
        label="Name"
        hint="Optional"
        autoComplete="name"
        value={name}
        readOnly={sending}
        onChange={(event) => setName(event.target.value)}
      />
      <Field
        label="Email"
        hint="Optional, so we can reply"
        type="email"
        autoComplete="email"
        value={email}
        readOnly={sending}
        onChange={(event) => setEmail(event.target.value)}
      />
    </div>
  );
}

type CancelProps = {
  defaultKind: FeedbackFormKind;
  clear: () => void;
  close?: () => void;
};

// Cancel discards the whole draft, back to the form as it opened, and closes
// the form when the host can.
function Cancel({ defaultKind, clear, close }: CancelProps) {
  const { reset, setValue } = useFeedback();
  return (
    <FeedbackCancel
      onClick={(event) => {
        event.preventDefault();
        reset();
        setValue(defaultKind);
        clear();
        close?.();
      }}
    />
  );
}

/**
 * A feedback form: Bug, Idea or Other, a message, then an optional name and
 * email. Send waits for a pick and a message.
 */
export function FeedbackForm({
  title = "Send feedback",
  placeholder,
  defaultKind = "bug",
  user,
  contact = true,
  onSubmit,
  onClose,
  thanks = "Got it. We read every message.",
  autoFocus,
  disabled,
  className,
}: FeedbackFormProps) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");

  return (
    <Feedback
      defaultValue={defaultKind}
      onSubmit={
        onSubmit &&
        ((feedback) =>
          // The save itself, which Feedback awaits for its error state.
          // eslint-disable-next-line no-restricted-syntax
          onSubmit({
            ...feedback,
            name: (user ? (user.name ?? "") : name).trim(),
            email: (user ? (user.email ?? "") : email).trim(),
          }))
      }
      disabled={disabled}
      className={className}
    >
      <FeedbackTitle className={cn(onClose && "pe-8")}>{title}</FeedbackTitle>
      <FeedbackChoices>
        {KINDS.map(({ value, label, tone, icon: Icon }) => (
          <FeedbackChoice key={value} value={value} label={label} tone={tone}>
            <span className="flex items-center gap-1.5 text-[0.8125rem] leading-[1.125rem] font-medium">
              <Icon />
              {label}
            </span>
          </FeedbackChoice>
        ))}
      </FeedbackChoices>
      <FeedbackNote
        when="always"
        required
        autoFocus={autoFocus}
        placeholder={(choices) =>
          placeholder ??
          KINDS.find((kind) => kind.value === choices[0]?.value)?.prompt ??
          "Pick one above, then tell us more"
        }
      />
      {contact ? (
        <Who
          user={user}
          name={name}
          email={email}
          setName={setName}
          setEmail={setEmail}
        />
      ) : null}
      <FeedbackError />
      <FeedbackFooter>
        <Cancel
          defaultKind={defaultKind}
          clear={() => {
            setName("");
            setEmail("");
          }}
          close={onClose}
        />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks>{thanks}</FeedbackThanks>
      {onClose ? <CloseButton close={onClose} /> : null}
    </Feedback>
  );
}
