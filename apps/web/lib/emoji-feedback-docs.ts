// Docs for the feedback primitive's three pickers: every example is the exact
// code a host writes, rendered live by components/docs/emoji-feedback-example.tsx.

export const EMOJI_FEEDBACK_IMPORT = "@/components/ui/feedback";

export type PrimitiveExample = {
  /** Short name for a choice shown beside Default in the preview. */
  previewLabel?: string;
  id: string;
  title: string;
  description: string;
  code: string;
};

export type PrimitivePart = {
  part: string;
  props: string;
  description: string;
};

export type PrimitiveVariant = "card" | "inline";

export type FeedbackPicker = "faces" | "stars" | "thumbs";

export const pickerPart = {
  faces: "FeedbackFaces",
  stars: "FeedbackStars",
  thumbs: "FeedbackThumbs",
} as const satisfies Record<FeedbackPicker, string>;

/** The question each picker's preview asks, per variant. */
export const pickerTitle = {
  faces: { card: "How was this page?", inline: "Was this helpful?" },
  stars: { card: "Rate this answer", inline: "Rate this page" },
  thumbs: { card: "Was this helpful?", inline: "Was this helpful?" },
} as const satisfies Record<FeedbackPicker, Record<PrimitiveVariant, string>>;

/** Adds the import line for the parts a snippet uses. */
export function withImports(body: string, extra = "") {
  const names = [
    ...new Set(body.match(/\b(?:Feedback\w*|useFeedback)\b/g) ?? []),
  ];
  // The root first, then parts A–Z, then the hook and the type.
  const rank = (name: string) =>
    name === "Feedback"
      ? 0
      : name === "useFeedback"
        ? 2
        : name === "FeedbackSubmission"
          ? 3
          : 1;
  names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const parts = names
    .map((name) =>
      name === "FeedbackSubmission" ? `  type ${name},` : `  ${name},`,
    )
    .join("\n");
  return `${extra}import {\n${parts}\n} from "${EMOJI_FEEDBACK_IMPORT}"\n\n${body}`;
}

export const actions = `  <FeedbackError />
  <FeedbackFooter>
    <FeedbackCancel />
    <FeedbackSend />
  </FeedbackFooter>
  <FeedbackThanks />`;

function previewBody(picker: FeedbackPicker, variant: PrimitiveVariant) {
  const root =
    variant === "inline" ? '<Feedback variant="inline">' : "<Feedback>";
  return `${root}
  <FeedbackTitle>${pickerTitle[picker][variant]}</FeedbackTitle>
  <${pickerPart[picker]} />
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`;
}

export function primitivePreviewCode(
  picker: FeedbackPicker,
  variant: PrimitiveVariant,
) {
  return withImports(previewBody(picker, variant));
}

const saveFeedback = `// Implement /api/feedback in your app: validate and store it there.
async function saveFeedback(feedback: FeedbackSubmission) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...feedback, page: window.location.pathname }),
  })
  if (!response.ok) throw new Error("Your feedback could not be saved.")
}`;

/** The preview wired to a real endpoint, for the Your backend tab. */
export function primitiveBackendCode(
  picker: FeedbackPicker,
  variant: PrimitiveVariant,
) {
  const body = previewBody(picker, variant).replace(
    "<Feedback",
    "<Feedback onSubmit={saveFeedback}",
  );
  const names = [...new Set(body.match(/\bFeedback\w*\b/g) ?? [])]
    .sort((a, b) =>
      (a === "Feedback" ? "" : a).localeCompare(b === "Feedback" ? "" : b),
    )
    .map((name) => `  ${name},`)
    .join("\n");
  return `"use client"

import {
${names}
  type FeedbackSubmission,
} from "${EMOJI_FEEDBACK_IMPORT}"

${saveFeedback}

export function PageFeedback() {
  return (
${body
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
  )
}`;
}

export const emojiExamples: PrimitiveExample[] = [
  {
    id: "description",
    title: "Title and description",
    description:
      "The title can be any heading, not only a question. A description sits under it in the card.",
    code: withImports(`<Feedback>
  <FeedbackTitle>Please leave feedback</FeedbackTitle>
  <FeedbackDescription>
    Ten seconds, and we read every note.
  </FeedbackDescription>
  <FeedbackFaces />
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`),
  },
  {
    id: "negative",
    title: "Ask why only after a low pick",
    description:
      'when="negative" opens the note after Awful or Bad. A happy pick shows Send alone, so nothing goes out by accident.',
    code: withImports(`<Feedback>
  <FeedbackTitle>How was checkout?</FeedbackTitle>
  <FeedbackFaces />
  <FeedbackNote when="negative" placeholder="What went wrong?" />
${actions}
</Feedback>`),
  },
  {
    id: "required",
    title: "Require a note",
    description: "Send waits for text before it sends the face and the note.",
    code: withImports(`<Feedback>
  <FeedbackTitle>How was the export?</FeedbackTitle>
  <FeedbackFaces />
  <FeedbackNote required placeholder="What should we fix?" />
${actions}
</Feedback>`),
  },
  {
    id: "faces-only",
    previewLabel: "Send on pick",
    title: "Send on pick",
    description:
      "Delete the note and footer and add submitOnPick: a click sends at once. Arrow keys only move the pick; Enter or Space sends it.",
    code: withImports(`<Feedback variant="inline" submitOnPick>
  <FeedbackTitle>Rate this answer</FeedbackTitle>
  <FeedbackFaces />
  <FeedbackError />
  <FeedbackThanks>Thanks!</FeedbackThanks>
</Feedback>`),
  },
  {
    id: "emoji",
    title: "Emoji faces",
    description:
      'variant="emoji" swaps the line icons for 😠 🙁 😐 🙂 😄. They stay grey until hovered or picked.',
    code: withImports(`<Feedback>
  <FeedbackTitle>How was this page?</FeedbackTitle>
  <FeedbackFaces variant="emoji" />
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`),
  },
  {
    id: "custom-faces",
    title: "Your own faces",
    description:
      "Pass FeedbackChoice children to choose the faces, their names and how many there are. Any glyph works: emoji, an image, or an icon.",
    code: withImports(`<Feedback>
  <FeedbackTitle>How did the setup go?</FeedbackTitle>
  <FeedbackFaces>
    <FeedbackChoice value={1} label="Broken">😡</FeedbackChoice>
    <FeedbackChoice value={3} label="Confusing">🤔</FeedbackChoice>
    <FeedbackChoice value={5} label="Smooth">😍</FeedbackChoice>
  </FeedbackFaces>
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`),
  },
  {
    id: "custom-part",
    title: "Add your own part",
    description:
      "useFeedback() reads the component from any child, so your own pieces sit beside the built-in ones.",
    code: withImports(
      `function NoteCount() {
  const { note } = useFeedback()
  return (
    <span className="me-auto text-xs text-muted-foreground tabular-nums">
      {note.length}/500
    </span>
  )
}

<Feedback>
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
</Feedback>`,
    ),
  },
  {
    id: "error",
    previewLabel: "Error",
    title: "Show why a send failed",
    description: "The first send fails. Retry sends the same rating and note.",
    code: withImports(
      `async function saveFeedback(feedback: FeedbackSubmission) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(feedback),
  })
  if (!response.ok) throw new Error("Couldn’t reach the server. Try again.")
}

<Feedback onSubmit={saveFeedback}>
  <FeedbackTitle>How was this page?</FeedbackTitle>
  <FeedbackFaces />
  <FeedbackNote placeholder="Tell us more (optional)" />
  <FeedbackError>
    {(error) => (error instanceof Error ? error.message : "Couldn’t send.")}
  </FeedbackError>
  <FeedbackFooter>
    <FeedbackCancel />
    <FeedbackSend />
  </FeedbackFooter>
  <FeedbackThanks />
</Feedback>`,
    ),
  },
  {
    id: "form",
    title: "Faces in your own form",
    description:
      "FeedbackFaces works without the rest. Each face is a native radio, so the pick submits with the form as 1 to 5.",
    code: withImports(
      `<form
  className="grid gap-3"
  onSubmit={(event) => {
    event.preventDefault()
    const experience = new FormData(event.currentTarget).get("experience")
    console.log({ experience }) // "1" to "5", or null with no pick
  }}
>
  <Label id="experience">How was Acme overall?</Label>
  <FeedbackFaces name="experience" aria-labelledby="experience" />
  <Textarea name="reason" placeholder="What could we have done better?" />
  <Button type="submit" variant="destructive">
    Cancel subscription
  </Button>
</form>`,
      `import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
`,
    ),
  },
];

export const emojiParts: PrimitivePart[] = [
  {
    part: "Feedback",
    props:
      'onSubmit, variant ("card" | "inline"), submitOnPick, value, defaultValue, onValueChange, disabled',
    description:
      "The root. onSubmit receives { value, label, tone, note, choices }; throw to show the error. Exposes data-state (idle, picked, sending, error, sent), data-variant and data-note for styling.",
  },
  {
    part: "FeedbackTitle",
    props: "children",
    description:
      "The heading. Any text, not only a question. It also names the faces for screen readers.",
  },
  {
    part: "FeedbackDescription",
    props: "children",
    description:
      "A muted line under the title. Card only: the inline bar stays one line.",
  },
  {
    part: "FeedbackFaces",
    props:
      'variant ("icon" | "emoji"), name, value, defaultValue, onValueChange, required',
    description:
      "The faces, as native radios. Icons follow your shadcn icon library. Works alone inside your own form.",
  },
  {
    part: "FeedbackChoice",
    props: "value, label, children",
    description:
      "One face. label is read by screen readers; children replace the glyph.",
  },
  {
    part: "FeedbackNote",
    props: 'when ("picked" | "negative" | "always"), required, textarea props',
    description:
      "The optional note, attached under the faces. Opens after any pick by default.",
  },
  {
    part: "FeedbackError",
    props: "children (node, or a function of the error)",
    description:
      "Shown right under the note after a failed send. Defaults to “Couldn’t send.” and wraps to any length.",
  },
  {
    part: "FeedbackFooter",
    props: "div props",
    description:
      "The action strip. Appears once a face is picked; put your own parts in it too.",
  },
  {
    part: "FeedbackCancel",
    props: "Button props",
    description:
      "Undoes the pick and closes the note without sending. What was typed comes back if a face is picked again.",
  },
  {
    part: "FeedbackSend",
    props: "Button props, pendingLabel, retryLabel",
    description:
      "Sends the face and the note. Keeps one width through Send, a spinner while sending, and Retry.",
  },
  {
    part: "FeedbackThanks",
    props: "children",
    description: "Replaces the component after a successful send.",
  },
  {
    part: "useFeedback()",
    props: "-",
    description:
      "Returns state, value, choice, note, error, noteOpen, send, reset and setNote, for parts you write yourself.",
  },
];

export const emojiBehavior = [
  "A pick opens the note. Send delivers the face and the trimmed note; the note is optional unless you add required. Cancel undoes the pick and closes the note without sending, and keeps what was typed for the next pick.",
  "While sending, the faces and note lock and Send shows a spinner without changing width. If onSubmit throws, the error appears under the note and Send becomes Retry. After a successful send, the thank-you replaces the component.",
  "Without onSubmit, nothing is saved: the component finishes locally and logs the feedback to the console so you can wire it up.",
  'The component takes its width from wherever you place it. The inline bar stays on one line where there is room and moves its choices under the title where there isn\'t, so it fits a popover or a narrow sidebar. To change how it looks, pass className to any part, or edit components/ui/feedback.tsx: every class that differs between variant="card" and variant="inline" sits in one object in that file, layouts.',
];

export const emojiAccessibility =
  "Faces are native radios in a radiogroup named by the title: Tab enters the group, arrow keys move and pick, Space picks. Each face has a 44px tall target and a visible focus ring. Errors are announced with role=alert and linked to the note; the thank-you is a status. The component fits a 288px container.";

export const starExamples: PrimitiveExample[] = [
  {
    id: "stars-negative",
    title: "Ask why only after a low rating",
    description:
      'when="negative" opens the note after one or two stars. Three to five show Send alone.',
    code: withImports(`<Feedback>
  <FeedbackTitle>How was checkout?</FeedbackTitle>
  <FeedbackStars />
  <FeedbackNote when="negative" placeholder="What went wrong?" />
${actions}
</Feedback>`),
  },
  {
    id: "stars-on-pick",
    previewLabel: "Send on pick",
    title: "Send on pick",
    description:
      "Delete the note and footer and add submitOnPick: a click sends the rating at once.",
    code: withImports(`<Feedback variant="inline" submitOnPick>
  <FeedbackTitle>Rate this answer</FeedbackTitle>
  <FeedbackStars />
  <FeedbackError />
  <FeedbackThanks>Thanks!</FeedbackThanks>
</Feedback>`),
  },
  {
    id: "stars-form",
    title: "Stars in your own form",
    description:
      "FeedbackStars works without the rest. Each star is a native radio, so the rating submits with the form as 1 to 5.",
    code: withImports(
      `<form
  className="grid gap-3"
  onSubmit={(event) => {
    event.preventDefault()
    const rating = new FormData(event.currentTarget).get("rating")
    console.log({ rating }) // "1" to "5", or null with no pick
  }}
>
  <Label id="rating">Rate your onboarding</Label>
  <FeedbackStars name="rating" aria-labelledby="rating" />
  <Button type="submit">Finish setup</Button>
</form>`,
      `import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
`,
    ),
  },
];

export const thumbExamples: PrimitiveExample[] = [
  {
    id: "thumbs-negative",
    title: "Ask why only after No",
    description:
      'when="negative" opens the note after a thumbs down. Yes shows Send alone.',
    code: withImports(`<Feedback>
  <FeedbackTitle>Did this answer your question?</FeedbackTitle>
  <FeedbackThumbs />
  <FeedbackNote when="negative" placeholder="What was missing?" />
${actions}
</Feedback>`),
  },
  {
    id: "thumbs-on-pick",
    previewLabel: "Send on pick",
    title: "Send on pick",
    description:
      "Delete the note and footer and add submitOnPick: a click sends Yes or No at once.",
    code: withImports(`<Feedback variant="inline" submitOnPick>
  <FeedbackTitle>Was this helpful?</FeedbackTitle>
  <FeedbackThumbs />
  <FeedbackError />
  <FeedbackThanks>Thanks!</FeedbackThanks>
</Feedback>`),
  },
  {
    id: "thumbs-words",
    title: "Words instead of icons",
    description:
      "Give each FeedbackChoice your own children. Yes stays positive and No stays negative.",
    code: withImports(`<Feedback>
  <FeedbackTitle>Was this helpful?</FeedbackTitle>
  <FeedbackThumbs>
    <FeedbackChoice value={1}>Yes</FeedbackChoice>
    <FeedbackChoice value={2}>No</FeedbackChoice>
  </FeedbackThumbs>
  <FeedbackNote when="negative" placeholder="What was missing?" />
${actions}
</Feedback>`),
  },
  {
    id: "thumbs-custom",
    title: "Your own pair",
    description:
      "Any two glyphs and names work. The label is what screen readers say and what onSubmit receives.",
    code: withImports(`<Feedback>
  <FeedbackTitle>How was the movie?</FeedbackTitle>
  <FeedbackThumbs>
    <FeedbackChoice value={1} label="Fresh">🍌</FeedbackChoice>
    <FeedbackChoice value={2} label="Rotten">🍅</FeedbackChoice>
  </FeedbackThumbs>
  <FeedbackNote placeholder="Tell us more (optional)" />
${actions}
</Feedback>`),
  },
];

const pickerRows: Record<FeedbackPicker, PrimitivePart> = {
  faces: emojiParts.find((row) => row.part === "FeedbackFaces")!,
  stars: {
    part: "FeedbackStars",
    props: "name, value, defaultValue, onValueChange, required",
    description:
      "Five stars, as native radios. Every star up to the pick fills. One or two are negative, three neutral, four and five positive.",
  },
  thumbs: {
    part: "FeedbackThumbs",
    props: "name, value, defaultValue, onValueChange, required",
    description:
      "Thumbs up (Yes, value 1, positive) and thumbs down (No, value 2, negative), as native radios.",
  },
};

const pickerNoun = {
  faces: "face",
  stars: "rating",
  thumbs: "answer",
} as const;

/** Everything a picker's docs page shows, from one source per picker. */
export function primitiveDocs(picker: FeedbackPicker) {
  const noun = pickerNoun[picker];
  return {
    previewCode: {
      card: primitivePreviewCode(picker, "card"),
      inline: primitivePreviewCode(picker, "inline"),
    },
    backendCode: {
      card: primitiveBackendCode(picker, "card"),
      inline: primitiveBackendCode(picker, "inline"),
    },
    examples: {
      faces: emojiExamples,
      stars: starExamples,
      thumbs: thumbExamples,
    }[picker],
    parts: emojiParts.map((row) =>
      row.part === "FeedbackFaces"
        ? pickerRows[picker]
        : row.part === "FeedbackChoice" && picker !== "faces"
          ? {
              ...row,
              description: `One ${picker === "stars" ? "star" : "thumb"}. label is read by screen readers and sent in onSubmit; children replace the glyph.`,
            }
          : row,
    ),
    behavior:
      picker === "faces"
        ? emojiBehavior
        : emojiBehavior.map((paragraph) =>
            paragraph
              .replaceAll("the faces", `the ${picker}`)
              .replaceAll("the face", `the ${noun}`),
          ),
    payload: `onSubmit receives { value, label, tone, note, choices }; throw to show the error and Retry. ${
      picker === "thumbs"
        ? "Yes sends value 1 and No sends value 2, not 0 and 1. note is the trimmed text, empty when skipped."
        : "value is 1 to 5, and tone is negative for 1–2, neutral for 3 and positive for 4–5. note is the trimmed text, empty when skipped."
    }`,
    usage:
      "Swap the picker part, <FeedbackFaces />, <FeedbackStars /> or <FeedbackThumbs />, to change what people pick; every other part stays the same. For your own picker, write <FeedbackChoices> with a <FeedbackChoice value label tone> per answer and any glyph as its child.",
    accessibility:
      picker === "faces"
        ? emojiAccessibility
        : emojiAccessibility
            .replace(
              "Faces are",
              `${picker === "stars" ? "Stars" : "Thumbs"} are`,
            )
            .replace(
              "Each face",
              `Each ${picker === "stars" ? "star" : "thumb"}`,
            ),
  };
}
