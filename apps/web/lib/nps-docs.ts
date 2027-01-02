// Docs for NPS, the feedback card with FeedbackScale: every example is the
// exact code a host writes, rendered live by components/docs/nps-example.tsx.

import {
  actions,
  emojiBehavior,
  emojiParts,
  EMOJI_FEEDBACK_IMPORT,
  withImports,
  type PrimitiveExample,
  type PrimitivePart,
} from "./emoji-feedback-docs";

export const npsTitle = "How likely are you to recommend us?";

/** The note's prompt follows the score; the docs preview uses the same words. */
export function npsNotePrompt(score: unknown) {
  return Number(score) >= 9
    ? "What do you love most?"
    : "What would make it a 10?";
}

const note = `  <FeedbackNote
    placeholder={([choice]) =>
      Number(choice?.value) >= 9
        ? "What do you love most?"
        : "What would make it a 10?"
    }
  />`;

const previewBody = `<Feedback>
  <FeedbackTitle>${npsTitle}</FeedbackTitle>
  <FeedbackScale />
${note}
${actions}
</Feedback>`;

const backendCode = `"use client"

import {
  Feedback,
  FeedbackCancel,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackScale,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackSubmission,
} from "${EMOJI_FEEDBACK_IMPORT}"

// Implement /api/nps in your app: validate and store it there.
async function saveScore(feedback: FeedbackSubmission) {
  const response = await fetch("/api/nps", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ score: feedback.value, note: feedback.note }),
  })
  if (!response.ok) throw new Error("Your score could not be saved.")
}

export function NpsSurvey() {
  return (
${previewBody
  .replace("<Feedback>", "<Feedback onSubmit={saveScore}>")
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
  )
}`;

export const npsExamples: PrimitiveExample[] = [
  {
    id: "nps-negative",
    previewLabel: "Low scores",
    title: "Ask why only after a low score",
    description:
      'when="negative" opens the note after 0 to 6. 7 to 10 show Send alone, so a happy score is one more click.',
    code: withImports(`<Feedback>
  <FeedbackTitle>${npsTitle}</FeedbackTitle>
  <FeedbackScale />
  <FeedbackNote when="negative" placeholder="What would make it a 10?" />
${actions}
</Feedback>`),
  },
  {
    id: "nps-on-pick",
    title: "Send on pick",
    description:
      "Delete the note and footer and add submitOnPick: a click sends the score at once. Arrow keys only move the pick; Enter or Space sends it.",
    code: withImports(`<Feedback submitOnPick>
  <FeedbackTitle>${npsTitle}</FeedbackTitle>
  <FeedbackScale />
  <FeedbackError />
  <FeedbackThanks>Thanks!</FeedbackThanks>
</Feedback>`),
  },
  {
    id: "nps-labels",
    title: "Your own question and labels",
    description:
      "Name your product in the title and set the words under each end of the scale.",
    code: withImports(`<Feedback>
  <FeedbackTitle>How likely are you to recommend Acme to a teammate?</FeedbackTitle>
  <FeedbackDescription>Think of the last month.</FeedbackDescription>
  <FeedbackScale lowLabel="Not at all" highLabel="Extremely likely" />
${note}
${actions}
</Feedback>`),
  },
  {
    id: "nps-form",
    title: "The scale in your own form",
    description:
      "FeedbackScale works without the rest. Each score is a native radio, so it submits with the form as 0 to 10.",
    code: withImports(
      `<form
  className="grid gap-3"
  onSubmit={(event) => {
    event.preventDefault()
    const score = new FormData(event.currentTarget).get("score")
    console.log({ score }) // "0" to "10", or null with no pick
  }}
>
  <Label id="score">How likely are you to recommend Acme?</Label>
  <FeedbackScale name="score" aria-labelledby="score" />
  <Button type="submit">Send</Button>
</form>`,
      `import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
`,
    ),
  },
];

const scaleRow: PrimitivePart = {
  part: "FeedbackScale",
  props:
    "lowLabel, highLabel, name, value, defaultValue, onValueChange, required",
  description:
    "0 to 10 as native radios, with Not likely and Very likely under the ends until the note opens. 0–6 are negative, 7–8 neutral, 9–10 positive. Card only.",
};

export const npsParts: PrimitivePart[] = emojiParts.flatMap((row) => {
  if (row.part === "FeedbackFaces") return [scaleRow];
  if (row.part === "FeedbackChoice") return [];
  if (row.part === "Feedback")
    return [
      {
        ...row,
        props:
          "onSubmit, submitOnPick, value, defaultValue, onValueChange, disabled",
      },
    ];
  if (row.part === "FeedbackNote")
    return [
      {
        ...row,
        props:
          'when ("picked" | "negative" | "always"), required, placeholder (text, or a function of the picks), textarea props',
        description:
          "The note, attached under the scale. Opens after any score by default; a placeholder function lets the prompt follow the score.",
      },
    ];
  return [
    {
      ...row,
      description: row.description
        .replace("a face is picked again", "a score is picked again")
        .replace("a face is picked", "a score is picked")
        .replace("the face and the note", "the score and the note")
        .replace("names the faces", "names the scale"),
    },
  ];
});

export const npsBehavior = [
  "A score opens the note, and the prompt can follow the score: pass placeholder a function of the picks. Send delivers the score and the trimmed note; the note is optional unless you add required. Cancel undoes the score and keeps what was typed for the next one.",
  emojiBehavior[1]!.replace("the faces", "the scale"),
  emojiBehavior[2]!,
  "NPS is card only: the inline bar has no room for eleven scores and their labels. The scale divides the card's width evenly, so it fits a 288px container. To change how it looks, pass className to any part, or edit components/ui/feedback.tsx.",
];

export const npsAccessibility =
  "Scores are native radios in a radiogroup named by the title and described by the labels under the ends: Tab enters the group, arrow keys move and pick, Space picks. Each score has a 44px tall target and a visible focus ring. Errors are announced with role=alert and linked to the note; the thank-you is a status.";

export function npsDocs() {
  return {
    previewCode: { card: withImports(previewBody) },
    backendCode: { card: backendCode },
    examples: npsExamples,
    parts: npsParts,
    behavior: npsBehavior,
    accessibility: npsAccessibility,
    payload:
      "onSubmit receives { value, label, tone, note, choices }: value is the score, 0 to 10, and tone is negative for 0–6, neutral for 7–8 and positive for 9–10. Throw to show the error and Retry. The example posts { score, note } to /api/nps; note is the trimmed text, empty when skipped.",
    usage:
      "NPS is the feedback card with <FeedbackScale /> as its picker. Every other part is the same as Emoji Feedback's, and the card is the only variant.",
  };
}
