import { blockDocs } from "./block-catalog";
import { widgetDocs } from "./widget-catalog";
import { PATTERN_WIDGETS } from "./docs-navigation";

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
  preview: PreviewId;
};

const componentCopy: Record<string, Pick<DirectoryEntry, "description">> = {
  form: {
    description:
      "Bug, Idea or Other, then a note whose prompt follows the pick.",
  },
  emoji: {
    description:
      "Five faces. Any pick opens an optional note, then Send or Cancel.",
  },
  thumbs: {
    description: "Yes or no. A thumbs down asks what went wrong.",
  },
  star: {
    description: "One to five stars. One or two stars ask what went wrong.",
  },
  nps: {
    description:
      "How likely to recommend, 0 to 10. Every score opens a note that follows it.",
  },
  survey: {
    description:
      "A few questions in one card, one at a time, saved together at Finish.",
  },
  response: {
    description:
      "Thumbs under an AI answer. A thumbs down asks why with reason chips.",
  },
  toast: {
    description:
      "“Something not working?” once per session, after an error or repeated dead clicks.",
  },
  selection: {
    description:
      "Select a sentence to suggest an edit or report it, with the quote attached.",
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
    preview: block.slug,
  })),
];

const bySlug = (slugs: string[]) =>
  slugs.map((slug) => {
    const entry = directory.find((candidate) =>
      candidate.href.endsWith(`/${slug}`),
    );
    if (!entry) throw new Error(`Missing directory entry: ${slug}`);
    return entry;
  });

export type LandingGroup = {
  title: string;
  lead: string;
  entries: DirectoryEntry[];
};

export type LandingSection = {
  id: string;
  title: string;
  lead: string;
  groups: LandingGroup[];
};

/** The landing page's two directories, each grouped by what the reader needs. */
export const landingSections: LandingSection[] = [
  {
    id: "where-you-will-use-them",
    title: "Where you will use them",
    lead: "Nine ready-made patterns, with the copy and placement already decided.",
    groups: [
      {
        title: "When something breaks",
        lead: "Give frustrated users one obvious place to say what went wrong.",
        entries: bySlug([
          "floating-feedback",
          "report-problem",
          "error-feedback",
        ]),
      },
      {
        title: "After something works",
        lead: "Ask how it went right after a task, in one tap.",
        entries: bySlug([
          "was-this-helpful",
          "after-task-rating",
          "response-feedback",
        ]),
      },
      {
        title: "In the moment",
        lead: "Ask at the exact point it matters: a failed request, a highlighted line, a cancelled plan.",
        entries: bySlug([
          "toast-feedback",
          "selection-feedback",
          "cancel-flow-survey",
        ]),
      },
    ],
  },
  {
    id: "start-from-a-component",
    title: "Or start from a component",
    lead: "Six components, grouped by what they ask.",
    groups: [
      {
        title: "Reactions",
        lead: "One tap, no typing. Low scores can ask what went wrong.",
        entries: bySlug(["emoji-feedback", "like-dislike", "star-rating"]),
      },
      {
        title: "Questions",
        lead: "When a reaction is not enough: a score, a few questions, or a typed report.",
        entries: bySlug(["nps", "survey", "feedback-form"]),
      },
    ],
  },
];
