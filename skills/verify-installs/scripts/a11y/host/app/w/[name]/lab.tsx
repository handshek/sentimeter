"use client";
import * as React from "react";
import {
  Feedback,
  FeedbackCancel,
  FeedbackError,
  FeedbackFaces,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackScale,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackDescription,
  FeedbackOption,
  FeedbackOptions,
} from "@/components/ui/feedback";
import {
  Survey,
  SurveyFooter,
  SurveyStep,
  SurveyThanks,
} from "@/components/ui/survey";
import { FeedbackForm } from "@/components/sentimeter/blocks/feedback-form";
import { ResponseFeedback } from "@/components/sentimeter/blocks/response-feedback";
import {
  ToastFeedback,
  reportProblem,
} from "@/components/sentimeter/blocks/toast-feedback";
import { SelectionFeedback } from "@/components/sentimeter/blocks/selection-feedback";
import { FloatingFeedback } from "@/components/sentimeter/blocks/floating-feedback";
import { ReportProblem } from "@/components/sentimeter/blocks/report-problem";
import { WasThisHelpful } from "@/components/sentimeter/blocks/was-this-helpful";
import { AfterTaskRating } from "@/components/sentimeter/blocks/after-task-rating";
import { CancelFlowSurvey } from "@/components/sentimeter/blocks/cancel-flow-survey";
import ErrorPage from "@/app/error";

async function save(fb: unknown) {
  const r = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...(fb as object), page: location.pathname }),
  });
  if (!r.ok) throw new Error("Your feedback could not be saved.");
}

function Card({
  variant,
  picker,
  title,
}: {
  variant?: "inline";
  picker: React.ReactNode;
  title: string;
}) {
  return (
    <Feedback variant={variant} onSubmit={save}>
      <FeedbackTitle>{title}</FeedbackTitle>
      {picker}
      <FeedbackNote placeholder="Tell us more (optional)" />
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </Feedback>
  );
}

export function Lab({ name }: { name: string }) {
  let body: React.ReactNode = <p>unknown {name}</p>;
  switch (name) {
    case "emoji":
      body = <Card picker={<FeedbackFaces />} title="How was this page?" />;
      break;
    case "emoji-inline":
      body = (
        <Card
          variant="inline"
          picker={<FeedbackFaces />}
          title="How was this page?"
        />
      );
      break;
    case "thumbs":
      body = <Card picker={<FeedbackThumbs />} title="Was this helpful?" />;
      break;
    case "stars":
      body = <Card picker={<FeedbackStars />} title="Rate this answer" />;
      break;
    case "nps":
      body = (
        <Card
          picker={<FeedbackScale />}
          title="How likely are you to recommend us?"
        />
      );
      break;
    case "survey":
      body = (
        <Survey onSubmit={save}>
          <SurveyStep>
            <FeedbackTitle>
              How was setting up your first project?
            </FeedbackTitle>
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
      break;
    case "feedback-form":
      body = <FeedbackForm onSubmit={save} />;
      break;
    case "response":
      body = <ResponseFeedback responseId="msg_1" onSubmit={save} />;
      break;
    case "toast":
      body = (
        <>
          <ToastFeedback onSubmit={save} />
          <button
            type="button"
            id="fail-btn"
            className="border px-3 py-2"
            onClick={() => reportProblem(new Error("Request failed"))}
          >
            Simulate a failed request
          </button>
        </>
      );
      break;
    case "selection":
      body = (
        <SelectionFeedback onSubmit={save}>
          <article className="max-w-md space-y-3">
            <h2 className="text-lg font-semibold">Connect your backend</h2>
            <p>
              Pass a submit handler to save feedback. Without one, the widget
              completes locally and nothing is sent.
            </p>
            <p>
              Resolve only after your server stores the payload. Throw to keep
              the widget open for a retry.
            </p>
          </article>
        </SelectionFeedback>
      );
      break;
    case "floating":
      body = (
        <>
          <p>Page content. Tab to the Feedback pill.</p>
          <FloatingFeedback onSubmit={save} />
        </>
      );
      break;
    case "report":
      body = <ReportProblem onSubmit={save} />;
      break;
    case "error-page":
      body = <ErrorPage error={new Error("x")} reset={() => {}} />;
      break;
    case "helpful":
      body = <WasThisHelpful onSubmit={save} />;
      break;
    case "after-task":
      body = <AfterTaskRating onSubmit={save} />;
      break;
    case "cancel":
      body = (
        <CancelFlowSurvey
          onSubmit={save}
          cancelPlan={async () => {
            await save({ cancelled: true });
          }}
          endsOn="Jan 15"
        />
      );
      break;
  }
  const [w, setW] = React.useState<string | null>(null);
  React.useEffect(
    () => setW(new URLSearchParams(location.search).get("w")),
    [],
  );
  return (
    <main
      style={w ? { maxWidth: Number(w) + 48 } : undefined}
      className="mx-auto w-full max-w-xl p-6 space-y-4"
    >
      <a href="#main" className="sr-only">
        skip
      </a>
      <h1 className="text-xl font-semibold">Lab: {name}</h1>
      <div id="main">{body}</div>
    </main>
  );
}
