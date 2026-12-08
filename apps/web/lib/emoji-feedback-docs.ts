// Docs for the emoji feedback primitive: every example is the exact code a
// host writes, rendered live by components/docs/emoji-feedback-example.tsx.

export const EMOJI_FEEDBACK_IMPORT = "@/components/ui/emoji-feedback";

export type PrimitiveExample = {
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

/** Adds the import line for the parts a snippet uses. */
function withImports(body: string, extra = "") {
  const names = [
    ...new Set(body.match(/\b(?:EmojiFeedback\w*|useEmojiFeedback)\b/g) ?? []),
  ];
  // The root first, then parts A–Z, then the hook and the type.
  const rank = (name: string) =>
    name === "EmojiFeedback"
      ? 0
      : name === "useEmojiFeedback"
        ? 2
        : name === "EmojiFeedbackSubmission"
          ? 3
          : 1;
  names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const parts = names
    .map((name) =>
      name === "EmojiFeedbackSubmission" ? `  type ${name},` : `  ${name},`,
    )
    .join("\n");
  return `${extra}import {\n${parts}\n} from "${EMOJI_FEEDBACK_IMPORT}"\n\n${body}`;
}

const actions = `  <EmojiFeedbackError />
  <EmojiFeedbackFooter>
    <EmojiFeedbackCancel />
    <EmojiFeedbackSend />
  </EmojiFeedbackFooter>
  <EmojiFeedbackThanks />`;

const previewBody = {
  card: `<EmojiFeedback>
  <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
${actions}
</EmojiFeedback>`,
  inline: `<EmojiFeedback variant="inline">
  <EmojiFeedbackTitle>Was this helpful?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
${actions}
</EmojiFeedback>`,
} satisfies Record<PrimitiveVariant, string>;

export function emojiPreviewCode(variant: PrimitiveVariant) {
  return withImports(previewBody[variant]);
}

const saveFeedback = `// Implement /api/feedback in your app: validate and store it there.
async function saveFeedback(feedback: EmojiFeedbackSubmission) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...feedback, page: window.location.pathname }),
  })
  if (!response.ok) throw new Error("Your feedback could not be saved.")
}`;

/** The preview wired to a real endpoint, for the Your backend tab. */
export function emojiBackendCode(variant: PrimitiveVariant) {
  const body = previewBody[variant].replace(
    "<EmojiFeedback",
    "<EmojiFeedback onSubmit={saveFeedback}",
  );
  const names = [...new Set(body.match(/\bEmojiFeedback\w*\b/g) ?? [])]
    .sort((a, b) =>
      (a === "EmojiFeedback" ? "" : a).localeCompare(
        b === "EmojiFeedback" ? "" : b,
      ),
    )
    .map((name) => `  ${name},`)
    .join("\n");
  return `"use client"

import {
${names}
  type EmojiFeedbackSubmission,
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
    code: withImports(`<EmojiFeedback>
  <EmojiFeedbackTitle>Please leave feedback</EmojiFeedbackTitle>
  <EmojiFeedbackDescription>
    Ten seconds, and we read every note.
  </EmojiFeedbackDescription>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
${actions}
</EmojiFeedback>`),
  },
  {
    id: "negative",
    title: "Ask why only after a low pick",
    description:
      'when="negative" opens the note after Awful or Bad. A happy pick shows Send alone, so nothing goes out by accident.',
    code: withImports(`<EmojiFeedback>
  <EmojiFeedbackTitle>How was checkout?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote when="negative" placeholder="What went wrong?" />
${actions}
</EmojiFeedback>`),
  },
  {
    id: "required",
    title: "Require a note",
    description: "Send waits for text before it sends the face and the note.",
    code: withImports(`<EmojiFeedback>
  <EmojiFeedbackTitle>How was the export?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote required placeholder="What should we fix?" />
${actions}
</EmojiFeedback>`),
  },
  {
    id: "faces-only",
    title: "Send on pick",
    description:
      "Delete the note and footer and add submitOnPick: a click sends at once. Arrow keys only move the pick; Enter or Space sends it.",
    code: withImports(`<EmojiFeedback variant="inline" submitOnPick>
  <EmojiFeedbackTitle>Rate this answer</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackError />
  <EmojiFeedbackThanks>Thanks!</EmojiFeedbackThanks>
</EmojiFeedback>`),
  },
  {
    id: "emoji",
    title: "Emoji faces",
    description:
      'variant="emoji" swaps the line icons for 😠 🙁 😐 🙂 😄. They stay grey until hovered or picked.',
    code: withImports(`<EmojiFeedback>
  <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces variant="emoji" />
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
${actions}
</EmojiFeedback>`),
  },
  {
    id: "custom-faces",
    title: "Your own faces",
    description:
      "Pass EmojiFeedbackFace children to choose the faces, their names and how many there are. Any glyph works: emoji, an image, or an icon.",
    code: withImports(`<EmojiFeedback>
  <EmojiFeedbackTitle>How did the setup go?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces>
    <EmojiFeedbackFace value={1} label="Broken">😡</EmojiFeedbackFace>
    <EmojiFeedbackFace value={3} label="Confusing">🤔</EmojiFeedbackFace>
    <EmojiFeedbackFace value={5} label="Smooth">😍</EmojiFeedbackFace>
  </EmojiFeedbackFaces>
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
${actions}
</EmojiFeedback>`),
  },
  {
    id: "custom-part",
    title: "Add your own part",
    description:
      "useEmojiFeedback() reads the widget from any child, so your own pieces sit beside the built-in ones.",
    code: withImports(
      `function NoteCount() {
  const { note } = useEmojiFeedback()
  return (
    <span className="me-auto text-xs text-muted-foreground tabular-nums">
      {note.length}/500
    </span>
  )
}

<EmojiFeedback>
  <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote maxLength={500} placeholder="Tell us more (optional)" />
  <EmojiFeedbackError />
  <EmojiFeedbackFooter>
    <NoteCount />
    <EmojiFeedbackCancel />
    <EmojiFeedbackSend />
  </EmojiFeedbackFooter>
  <EmojiFeedbackThanks />
</EmojiFeedback>`,
    ),
  },
  {
    id: "error",
    title: "Show why a send failed",
    description:
      "Throw from onSubmit and the error appears under the note, with Send turned into Retry. A function child gets what you threw.",
    code: withImports(
      `async function saveFeedback(feedback: EmojiFeedbackSubmission) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    body: JSON.stringify(feedback),
  })
  if (!response.ok) throw new Error("Couldn’t reach the server. Try again.")
}

<EmojiFeedback onSubmit={saveFeedback}>
  <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
  <EmojiFeedbackFaces />
  <EmojiFeedbackNote placeholder="Tell us more (optional)" />
  <EmojiFeedbackError>
    {(error) => (error instanceof Error ? error.message : "Couldn’t send.")}
  </EmojiFeedbackError>
  <EmojiFeedbackFooter>
    <EmojiFeedbackCancel />
    <EmojiFeedbackSend />
  </EmojiFeedbackFooter>
  <EmojiFeedbackThanks />
</EmojiFeedback>`,
    ),
  },
  {
    id: "form",
    title: "Faces in your own form",
    description:
      "EmojiFeedbackFaces works without the rest. Each face is a native radio, so the pick submits with the form as 1 to 5.",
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
  <EmojiFeedbackFaces name="experience" aria-labelledby="experience" />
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
    part: "EmojiFeedback",
    props:
      'onSubmit, variant ("card" | "inline"), submitOnPick, value, defaultValue, onValueChange, disabled',
    description:
      "The root. onSubmit receives { rating, note }; throw to show the error. Exposes data-state (idle, picked, sending, error, sent), data-variant and data-note for styling.",
  },
  {
    part: "EmojiFeedbackTitle",
    props: "children",
    description:
      "The heading. Any text, not only a question. It also names the faces for screen readers.",
  },
  {
    part: "EmojiFeedbackDescription",
    props: "children",
    description:
      "A muted line under the title. Card only: the inline bar stays one line.",
  },
  {
    part: "EmojiFeedbackFaces",
    props:
      'variant ("icon" | "emoji"), name, value, defaultValue, onValueChange, required',
    description:
      "The faces, as native radios. Icons follow your shadcn icon library. Works alone inside your own form.",
  },
  {
    part: "EmojiFeedbackFace",
    props: "value, label, children",
    description:
      "One face. label is read by screen readers; children replace the glyph.",
  },
  {
    part: "EmojiFeedbackNote",
    props: 'when ("picked" | "negative" | "always"), required, textarea props',
    description:
      "The optional note, attached under the faces. Opens after any pick by default.",
  },
  {
    part: "EmojiFeedbackError",
    props: "children (node, or a function of the error)",
    description:
      "Shown right under the note after a failed send. Defaults to “Couldn’t send.” and wraps to any length.",
  },
  {
    part: "EmojiFeedbackFooter",
    props: "div props",
    description:
      "The action strip. Appears once a face is picked; put your own parts in it too.",
  },
  {
    part: "EmojiFeedbackCancel",
    props: "Button props",
    description:
      "Undoes the pick and closes the note without sending. What was typed comes back if a face is picked again.",
  },
  {
    part: "EmojiFeedbackSend",
    props: "Button props, pendingLabel, retryLabel",
    description:
      "Sends the face and the note. Keeps one width through Send, a spinner while sending, and Retry.",
  },
  {
    part: "EmojiFeedbackThanks",
    props: "children",
    description: "Replaces the widget after a successful send.",
  },
  {
    part: "useEmojiFeedback()",
    props: "-",
    description:
      "Returns state, rating, note, error, noteOpen, send, reset and setNote, for parts you write yourself.",
  },
];

export const emojiBehavior = [
  "A pick opens the note. Send delivers the face and the trimmed note; the note is optional unless you add required. Cancel undoes the pick and closes the note without sending, and keeps what was typed for the next pick.",
  "While sending, the faces and note lock and Send shows a spinner without changing width. If onSubmit throws, the error appears under the note and Send becomes Retry. After a successful send, the thank-you replaces the widget.",
  "Without onSubmit, nothing is saved: the widget finishes locally and logs the feedback to the console so you can wire it up.",
];

export const emojiAccessibility =
  "Faces are native radios in a radiogroup named by the title: Tab enters the group, arrow keys move and pick, Space picks. Each face has a 44px tall target and a visible focus ring. Errors are announced with role=alert and linked to the note; the thank-you is a status. The widget fits a 288px container.";
