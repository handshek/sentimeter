"use client";
// Test lab: renders one widget (?w=<id>) wired with the docs' submit pattern. ?nosubmit=1 omits onSubmit.
import * as React from "react";
import {
  Feedback,
  FeedbackCancel,
  FeedbackError,
  FeedbackFaces,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackStars,
  FeedbackThanks,
  FeedbackThumbs,
  FeedbackTitle,
  FeedbackScale,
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
  type SurveyAnswer,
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

async function post(path: string, widget: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-widget": widget },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
const saver = (widget: string) => async (feedback: any) =>
  post("/api/feedback", widget, {
    ...feedback,
    page: window.location.pathname,
  });

export function Lab({
  w,
  nosubmit,
  onNav,
}: {
  w: string;
  nosubmit?: boolean;
  onNav?: () => void;
}) {
  const s = (id: string) => (nosubmit ? undefined : saver(id));
  const submit = s(w) as any;
  let body: React.ReactNode = <p>pick a widget</p>;
  switch (w) {
    case "emoji":
    case "like":
    case "star":
    case "nps": {
      const Picker = {
        emoji: <FeedbackFaces />,
        like: <FeedbackThumbs />,
        star: <FeedbackStars />,
        nps: <FeedbackScale />,
      }[w];
      body = (
        <Feedback onSubmit={submit}>
          <FeedbackTitle>How was this page?</FeedbackTitle>
          {Picker}
          <FeedbackNote placeholder="Tell us more (optional)" />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      );
      break;
    }
    case "survey":
      body = (
        <Survey
          onSubmit={
            nosubmit
              ? undefined
              : async (answers: SurveyAnswer[]) =>
                  post("/api/feedback", "survey", {
                    answers,
                    page: window.location.pathname,
                  })
          }
          onStep={
            nosubmit
              ? undefined
              : (answer, index) => {
                  void post("/api/step", "survey-step", { answer, index });
                }
          }
        >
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
    case "form":
      body = <FeedbackForm onSubmit={submit} />;
      break;
    case "response":
      body = (
        <div className="rounded border p-3">
          <p className="mb-2 text-sm">An AI answer goes here.</p>
          <ResponseFeedback onSubmit={submit} />
        </div>
      );
      break;
    case "toast":
      body = (
        <>
          <ToastFeedback onSubmit={submit} />
          <button
            id="raise"
            type="button"
            onClick={() => reportProblem(new Error("Request failed <b>x</b>"))}
          >
            Simulate a failed request
          </button>
          <button
            id="raise-str"
            type="button"
            onClick={() => reportProblem("plain string problem")}
          >
            Raise with string
          </button>
        </>
      );
      break;
    case "selection":
      body = (
        <SelectionFeedback onSubmit={submit}>
          <article id="article">
            <h2>Connect your backend</h2>
            <p id="p1">
              Pass a submit handler to save feedback. Without one, the widget
              completes locally and nothing is sent.
            </p>
            <p id="p2">
              Resolve only after your server stores the payload. Throw to keep
              the widget open for a retry.
            </p>
            <p id="p3">{"Long   text with   odd\n spacing. ".repeat(60)}</p>
          </article>
        </SelectionFeedback>
      );
      break;
    case "floating":
      body = <FloatingFeedback onSubmit={submit} />;
      break;
    case "report":
      body = <ReportProblem onSubmit={submit} />;
      break;
    case "error":
      body = (
        <ErrorPage
          error={Object.assign(new Error("secret message"), {
            digest: "dig123",
          })}
          reset={() => {}}
        />
      );
      break;
    case "helpful":
      body = <WasThisHelpful onSubmit={submit} />;
      break;
    case "aftertask":
      body = <AfterTaskRating onSubmit={submit} />;
      break;
    case "cancel":
      body = (
        <CancelFlowSurvey
          onSubmit={submit}
          cancelPlan={async () => {
            await post("/api/cancel", "cancel-plan", { cancelled: true });
          }}
        />
      );
      break;
  }
  return (
    <main className="mx-auto max-w-md p-6">
      <nav className="mb-4 flex gap-3 text-sm">
        <a id="away-hard" href="/?w=none">
          hard-nav away
        </a>
        <button id="away-soft" type="button" onClick={onNav}>
          soft-nav away
        </button>
      </nav>
      <div id="widget-root">{body}</div>
    </main>
  );
}
