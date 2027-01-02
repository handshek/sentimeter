// Docs for Survey: every example is the exact code a host writes, rendered
// live by components/docs/survey-example.tsx.

import {
  actions,
  EMOJI_FEEDBACK_IMPORT,
  type PrimitiveExample,
  type PrimitivePart,
} from "./emoji-feedback-docs";

export const SURVEY_IMPORT = "@/components/ui/survey";

/** Imports the Feedback and Survey parts a snippet uses, from their two files. */
function withSurveyImports(body: string, extra = "") {
  // The root first, then parts A–Z, then types.
  const used = (root: "Feedback" | "Survey") => {
    const names = [
      ...new Set(body.match(new RegExp(`\\b${root}\\w*\\b`, "g")) ?? []),
    ];
    const rank = (name: string) =>
      name === root ? 0 : /(?:Submission|Answer)$/.test(name) ? 2 : 1;
    return names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  };
  const block = (root: "Feedback" | "Survey", from: string) => {
    const names = used(root);
    if (!names.length) return "";
    const list = names
      .map((name) =>
        /(?:Submission|Answer)$/.test(name) ? `  type ${name},` : `  ${name},`,
      )
      .join("\n");
    return `import {\n${list}\n} from "${from}"\n`;
  };
  return `${extra}${block("Feedback", EMOJI_FEEDBACK_IMPORT)}${block("Survey", SURVEY_IMPORT)}\n${body}`;
}

/** The opening and four steps of the main preview, shared by its code and backend code. */
const steps = `  <SurveyIntro>
    <FeedbackTitle>Got two minutes?</FeedbackTitle>
    <FeedbackDescription>
      Four quick questions about your first week with Acme. Your answers
      shape what we fix next.
    </FeedbackDescription>
  </SurveyIntro>
  <SurveyStep>
    <FeedbackTitle>How was setting up your first project?</FeedbackTitle>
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
      <FeedbackChoice value="bug" label="Bug">Bug</FeedbackChoice>
      <FeedbackChoice value="idea" label="Idea">Idea</FeedbackChoice>
      <FeedbackChoice value="other" label="Other">Other</FeedbackChoice>
    </FeedbackChoices>
    <FeedbackNote when="always" placeholder="Tell us more (optional)" />
  </SurveyStep>
  <SurveyFooter />
  <SurveyThanks />`;

const previewBody = `<Survey>
${steps}
</Survey>`;

const backendCode = `"use client"

${withSurveyImports(
  `// Implement /api/survey in your app: validate and store it there.
async function saveAnswers(answers: SurveyAnswer[]) {
  const response = await fetch("/api/survey", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers, page: window.location.pathname }),
  })
  if (!response.ok) throw new Error("Your answers could not be saved.")
}

export function OnboardingSurvey() {
  return (
${`<Survey onSubmit={saveAnswers}>
${steps}
</Survey>`
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
  )
}`,
)}`;

export const surveyExamples: PrimitiveExample[] = [
  {
    id: "survey-reasons",
    previewLabel: "One question",
    title: "One question: why are you leaving?",
    description:
      "A single question needs no survey. The feedback card with FeedbackOptions lists the reasons as rows, and each reason asks its own follow-up in the note.",
    code: withSurveyImports(`<Feedback>
  <FeedbackTitle>Why are you leaving?</FeedbackTitle>
  <FeedbackDescription>One click helps us improve.</FeedbackDescription>
  <FeedbackOptions>
    <FeedbackOption
      value="too-expensive"
      notePlaceholder="What would make it worth the price?"
    >
      Too expensive
    </FeedbackOption>
    <FeedbackOption value="not-working" notePlaceholder="What didn’t work?">
      Something didn’t work
    </FeedbackOption>
    <FeedbackOption value="missing-feature" notePlaceholder="What’s missing?">
      Missing a feature I need
    </FeedbackOption>
    <FeedbackOption value="switching" notePlaceholder="What are you switching to?">
      Switching to another tool
    </FeedbackOption>
    <FeedbackOption value="other">Other</FeedbackOption>
  </FeedbackOptions>
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`),
  },
  {
    id: "survey-reward",
    title: "A reward for answering",
    description:
      "SurveyIntro and SurveyThanks take any children. Here the opening says what people get for answering, and the thank-you hands over a discount code with Copy and a button to claim it.",
    code: withSurveyImports(
      `function Reward() {
  const [copied, setCopied] = React.useState(false)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 pt-3 text-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-foreground/5">
          <GiftIcon className="size-4.5" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Thanks for answering</p>
          <p className="text-[0.8125rem] text-muted-foreground">
            Here’s 20% off your next month. The code works until Jan 31.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-input bg-muted/40 py-1 ps-3 pe-1">
        <span className="font-mono text-[0.8125rem] font-medium tracking-wide">
          THANKS20
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={async () => {
            await navigator.clipboard.writeText("THANKS20")
            setCopied(true)
          }}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <Button className="w-full" asChild>
        <a href="/billing?code=THANKS20">Claim 20% off</a>
      </Button>
    </div>
  )
}

<Survey>
  <SurveyIntro>
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <GiftIcon className="size-4.5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Get 20% off your next month</p>
        <p className="text-[0.8125rem] text-muted-foreground">
          Answer two questions about your first week. It takes under a minute.
        </p>
      </div>
    </div>
  </SurveyIntro>
  <SurveyStep>
    <FeedbackTitle>How was your first week with Acme?</FeedbackTitle>
    <FeedbackFaces />
  </SurveyStep>
  <SurveyStep>
    <FeedbackTitle>How likely are you to recommend Acme?</FeedbackTitle>
    <FeedbackScale />
  </SurveyStep>
  <SurveyFooter />
  <SurveyThanks>
    <Reward />
  </SurveyThanks>
</Survey>`,
      `import * as React from "react"
import { CheckIcon, CopyIcon, GiftIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
`,
    ),
  },
  {
    id: "survey-landing",
    title: "At the end of a landing page",
    description:
      "Place the survey where people finish reading. It takes its width from its container, up to 21rem, and asks one short question at a time.",
    code: withSurveyImports(`<section className="flex flex-col items-center gap-6 px-6 py-16 text-center">
  <div className="flex flex-col gap-2">
    <h2 className="text-2xl font-semibold tracking-tight">Help shape Acme</h2>
    <p className="text-muted-foreground">Two questions, under a minute.</p>
  </div>
  <Survey className="text-start">
    <SurveyStep>
      <FeedbackTitle>What brought you here today?</FeedbackTitle>
      <FeedbackOptions>
        <FeedbackOption value="evaluating">Evaluating tools for my team</FeedbackOption>
        <FeedbackOption value="curious">Just curious</FeedbackOption>
        <FeedbackOption value="customer">I already use Acme</FeedbackOption>
      </FeedbackOptions>
    </SurveyStep>
    <SurveyStep optional>
      <FeedbackTitle>How clear is this page?</FeedbackTitle>
      <FeedbackDescription>Optional.</FeedbackDescription>
      <FeedbackFaces />
      <FeedbackNote when="negative" placeholder="What was unclear?" />
    </SurveyStep>
    <SurveyFooter />
    <SurveyThanks />
  </Survey>
</section>`),
  },
];

export const surveyParts: PrimitivePart[] = [
  {
    part: "Survey",
    props: "onSubmit, onStep, onDismiss, div props",
    description:
      "The card. onSubmit receives every answer at Finish, one per step in order, null for a skipped step; throw to show the error and Retry. onStep reports each answer as the person moves on. onDismiss runs when the person declines SurveyIntro, and the survey hides. Exposes data-state (open, sending, error, sent).",
  },
  {
    part: "SurveyIntro",
    props: "startLabel, dismissLabel, children",
    description:
      "Optional opening slide, written before the first step. Holds any content, such as a FeedbackTitle and FeedbackDescription, then Not now and Start. Pass dismissLabel={null} to leave out Not now. The line and count wait until Start.",
  },
  {
    part: "SurveyStep",
    props: "optional, value, defaultValue, onValueChange, disabled",
    description:
      "One question, written directly inside Survey. Holds the Feedback parts: FeedbackTitle, FeedbackDescription, one picker and FeedbackNote. optional lets Next move on with nothing picked.",
  },
  {
    part: "Feedback pickers",
    props:
      "FeedbackFaces, FeedbackStars, FeedbackThumbs, FeedbackScale, FeedbackOptions, FeedbackChoices",
    description:
      "Any picker from components/ui/feedback.tsx. FeedbackOptions lists reasons as rows; multiple makes them checkboxes.",
  },
  {
    part: "FeedbackNote",
    props: 'when ("picked" | "negative" | "always"), required, placeholder',
    description:
      "An optional note under the step's picker. required makes Next wait for text.",
  },
  {
    part: "SurveyFooter",
    props: "nextLabel, finishLabel, backLabel, retryLabel, errorLabel",
    description:
      "The count (“2 of 4”) on the left, then Back from the second step and Next, which reads Finish on the last step. A failed send shows its error just above.",
  },
  {
    part: "SurveyThanks",
    props: "children",
    description:
      "Replaces the steps once the answers are saved. Without children it shows a check and “Thanks for the feedback!”; children can be anything, such as a reward.",
  },
];

export const surveyBehavior = [
  "With SurveyIntro, the survey opens on that slide: what it's about and how long it takes, with Not now and Start. There is no line or count until Start. Not now hides the survey and calls onDismiss.",
  "Each step shows one question. Next waits for an answer, and for text when the note is required, then moves on; on the last step it reads Finish. Back returns with the answer as it was left. On a step marked optional, Next also works with nothing picked, and that step is saved as skipped (null).",
  "A 2px line along the card's top edge fills as steps are answered, so it starts empty on the first question and is full when Finish is pressed, before the thank-you shows. The count at the footer's left reads “2 of 4”. Steps change with a short fade, never a slide.",
  "Answers are saved together at Finish through onSubmit(answers); leaving halfway sends nothing. onStep reports each answer as the person moves on, for hosts that keep partial answers. While sending, Finish shows a spinner; if onSubmit throws, the error appears above the footer and Finish becomes Retry. After a successful send, SurveyThanks replaces the steps.",
  "Without onSubmit, nothing is saved: the survey finishes locally and logs the answers to the console so you can wire it up.",
  "The survey is card only. It takes its width from where you place it, up to 21rem, and fits a 288px container. Every part starts on the card's 12px edge.",
];

export const surveyAccessibility =
  "Each step is a group named by its title, and its picker keeps native radios or checkboxes, so Tab and the arrow keys work as in the feedback card. Next and Back move focus to the new step, so the whole survey can be finished from the keyboard. Every target is at least 44px tall. Errors use role=alert and the thank-you is a status.";

export function surveyDocs() {
  return {
    previewCode: { card: withSurveyImports(previewBody) },
    backendCode: { card: backendCode },
    examples: surveyExamples,
    parts: surveyParts,
    behavior: surveyBehavior,
    accessibility: surveyAccessibility,
    payload:
      "onSubmit receives one answer per step, in order: { value, label, tone, note, choices } for an answered step, or null for a skipped one. Throw to show the error and Retry. With multiple picks on a step, value and label carry only the first pick and choices holds all of them in order. The example posts { answers, page } to /api/survey.",
    usage:
      "Write an optional SurveyIntro, each SurveyStep directly inside Survey, then SurveyFooter and SurveyThanks. A step holds the same parts as the feedback card: a title, an optional description, one picker and an optional note.",
  };
}
