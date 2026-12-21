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

/** A section lists its cards in titled groups, or in one plain row. */
export type LandingSection = {
  id: string;
  title: string;
  lead: string;
} & (
  | { entries: DirectoryEntry[]; groups?: never }
  | { groups: LandingGroup[]; entries?: never }
);

/** The landing page's two directories: what to install, then where it fits. */
export const landingSections: LandingSection[] = [
  {
    id: "components",
    title: "Components",
    lead: "Pick the kind of answer you want. Each one installs as source files you own.",
    entries: bySlug([
      "emoji-feedback",
      "like-dislike",
      "star-rating",
      "nps",
      "survey",
      "feedback-form",
    ]),
  },
  {
    id: "where-you-will-use-them",
    title: "Where they fit",
    lead: "Nine ready-made patterns, with the copy and placement already decided.",
    groups: [
      {
        title: "On an error",
        lead: "Catch people right after something has gone wrong.",
        entries: bySlug(["error-feedback", "toast-feedback", "report-problem"]),
      },
      {
        title: "After a task",
        lead: "Ask once it is done, or called off, while it is fresh.",
        entries: bySlug([
          "was-this-helpful",
          "after-task-rating",
          "cancel-flow-survey",
        ]),
      },
      {
        title: "Always there",
        lead: "Stay on the page so people can speak up whenever they like.",
        entries: bySlug([
          "floating-feedback",
          "selection-feedback",
          "response-feedback",
        ]),
      },
    ],
  },
];
