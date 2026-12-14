import { blockDocs } from "./block-catalog";
import { widgetDocs } from "./widget-catalog";
import { PATTERN_WIDGETS } from "./docs-navigation";

export type Situation =
  "When something breaks" | "After something works" | "When someone leaves";

export type PreviewId =
  | "form"
  | "toast"
  | "selection"
  | "floating-feedback"
  | "report-problem"
  | "error-feedback"
  | "emoji"
  | "thumbs"
  | "star"
  | "nps"
  | "response"
  | "was-this-helpful"
  | "after-task-rating"
  | "survey"
  | "cancel-flow-survey";

export type DirectoryEntry = {
  name: string;
  href: string;
  description: string;
  kind: "Component" | "Pattern";
  situation: Situation;
  preview: PreviewId;
};

export const situations: { title: Situation; lead: string }[] = [
  {
    title: "When something breaks",
    lead: "Give frustrated users one obvious place to say what went wrong.",
  },
  {
    title: "After something works",
    lead: "Ask how it went right after a task, in one tap.",
  },
  {
    title: "When someone leaves",
    lead: "Learn why people cancel without a long survey.",
  },
];

const componentCopy: Record<
  string,
  Pick<DirectoryEntry, "description" | "situation">
> = {
  form: {
    description:
      "Bug, Idea or Other, then a note whose prompt follows the pick.",
    situation: "When something breaks",
  },
  emoji: {
    description:
      "Five faces. Any pick opens an optional note, then Send or Cancel.",
    situation: "After something works",
  },
  thumbs: {
    description: "Yes or no. A thumbs down asks what went wrong.",
    situation: "After something works",
  },
  star: {
    description: "One to five stars. One or two stars ask what went wrong.",
    situation: "After something works",
  },
  nps: {
    description:
      "How likely to recommend, 0 to 10. Every score opens a note that follows it.",
    situation: "After something works",
  },
  survey: {
    description:
      "A few questions in one card, one at a time, saved together at Finish.",
    situation: "After something works",
  },
  response: {
    description:
      "Thumbs under an AI answer. A thumbs down asks why with reason chips.",
    situation: "After something works",
  },
  toast: {
    description:
      "“Something not working?” once per session, after an error or repeated dead clicks.",
    situation: "When something breaks",
  },
  selection: {
    description:
      "Select a sentence to suggest an edit or report it, with the quote attached.",
    situation: "When something breaks",
  },
};

/** Every widget page, the Components page's grid. */
export const widgetEntries: DirectoryEntry[] = widgetDocs.map((widget) => {
  const copy = componentCopy[widget.preview];
  if (!copy) throw new Error(`Missing directory copy: ${widget.slug}`);
  return {
    name: widget.name,
    href: `/components/${widget.slug}`,
    kind: PATTERN_WIDGETS.has(widget.slug)
      ? ("Pattern" as const)
      : ("Component" as const),
    preview: widget.preview,
    ...copy,
  };
});

export const directory: DirectoryEntry[] = [
  ...widgetEntries,
  ...blockDocs.map((block) => ({
    name: block.name,
    href: `/components/patterns/${block.slug}`,
    description: block.description,
    kind: "Pattern" as const,
    situation: block.situationGroup,
    preview: block.slug,
  })),
];

const order: PreviewId[] = [
  "form",
  "toast",
  "selection",
  "floating-feedback",
  "report-problem",
  "error-feedback",
  "emoji",
  "thumbs",
  "star",
  "nps",
  "response",
  "was-this-helpful",
  "after-task-rating",
  "survey",
  "cancel-flow-survey",
];

export function entriesFor(situation: Situation) {
  return directory
    .filter((entry) => entry.situation === situation)
    .sort((a, b) => order.indexOf(a.preview) - order.indexOf(b.preview));
}
