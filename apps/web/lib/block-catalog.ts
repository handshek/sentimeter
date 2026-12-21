import registry from "registry/registry.json";
import type { WidgetDocRow } from "./widget-catalog";

export type BlockSlug =
  | "floating-feedback"
  | "report-problem"
  | "error-feedback"
  | "was-this-helpful"
  | "after-task-rating"
  | "cancel-flow-survey";

export type BlockSituation =
  "When something breaks" | "After something works" | "When someone leaves";

export type BlockDocConfig = {
  name: string;
  slug: BlockSlug;
  description: string;
  kind: "Pattern";
  situationGroup: BlockSituation;
  registryName: string;
  props: WidgetDocRow[];
  /** What the host imports, and the type onSubmit receives. */
  exportName: string;
  /** True when exportName is the file's default export, not a named one. */
  defaultExport?: boolean;
  payloadType: string | null;
};

const row = (
  prop: string,
  type: string,
  defaultValue: string,
  description: string,
): WidgetDocRow => ({ prop, type, defaultValue, description });

const blockProps: Record<BlockSlug, WidgetDocRow[]> = {
  "floating-feedback": [
    row(
      "onSubmit",
      "(report: FloatingFeedbackReport) => void | Promise<void>",
      "-",
      "Saves { value, label, tone, note, choices, page }: value is bug (negative), idea (positive) or other (neutral), and page is the path it came from. Throw to show the error and Retry. Without it, the report finishes locally.",
    ),
    row(
      "corner",
      '"bottom-right" | "bottom-left"',
      '"bottom-right"',
      "Which corner the button sits in.",
    ),
    row("label", "string", '"Feedback"', "Text on the button."),
  ],
  "report-problem": [
    row(
      "onSubmit",
      "(report: ProblemReport) => void | Promise<void>",
      "-",
      "Saves { value, label, tone, note, choices, page }: value is broken, confusing or other, every tone is neutral, and page is the path it came from. Throw to show the error and Retry. Without it, the report finishes locally.",
    ),
    row(
      "label",
      "string",
      '"Report a problem"',
      "Text on the button that opens the dialog.",
    ),
  ],
  "error-feedback": [
    row(
      "sendReport",
      "(report: ErrorReport) => void | Promise<void>",
      "-",
      "A function in the installed app/error.tsx, not a prop: replace its body with your own save. It receives { value, label, tone, note, choices, digest }; digest is optional and never the error's message or stack.",
    ),
    row(
      "error",
      "Error & { digest?: string }",
      "-",
      "Passed by Next.js. Only the digest goes into the report, beside the note.",
    ),
    row(
      "reset",
      "() => void",
      "-",
      "Passed by Next.js. Try again calls it to re-render the segment.",
    ),
  ],
  "was-this-helpful": [
    row(
      "onSubmit",
      "(feedback: FeedbackSubmission) => void | Promise<void>",
      "-",
      "Saves { value, label, tone, note, choices }: Yes is 1 (positive), No is 2 (negative); there is no page. Throw to show the error and Retry. Without it, the answer finishes locally.",
    ),
    row(
      "question",
      "string",
      '"Was this helpful?"',
      "The question beside the thumbs.",
    ),
  ],
  "after-task-rating": [
    row(
      "onSubmit",
      "(feedback: FeedbackSubmission) => void | Promise<void>",
      "-",
      "Saves { value, label, tone, note, choices }: value is 1 to 5; there is no page. Throw to show the error and Retry. Without it, the rating finishes locally.",
    ),
    row(
      "done",
      "string",
      '"Order placed"',
      "The success line above the rating.",
    ),
    row("question", "string", '"How was checkout?"', "The rating question."),
  ],
  "cancel-flow-survey": [
    row(
      "cancelPlan",
      "() => void | Promise<void>",
      "required",
      "Your real cancellation. It runs after the reason is saved; if it throws, the reason and note are kept for Retry.",
    ),
    row(
      "onSubmit",
      "(feedback: FeedbackSubmission) => void | Promise<void>",
      "-",
      "Saves { value, label, tone, note, choices }: value is the reason, such as too-expensive, with no page. A retry after a failed cancellation doesn't save it twice. Without it, nothing is saved and only cancelPlan runs.",
    ),
    row("planName", "string", '"Pro"', "Plan name in the dialog title."),
    row(
      "endsOn",
      "string",
      "-",
      'When the plan ends, such as "30 Nov". Without it, the dialog says the end of this billing period.',
    ),
  ],
};

const blockExports: Record<
  BlockSlug,
  {
    exportName: string;
    defaultExport?: boolean;
    payloadType: string | null;
  }
> = {
  "floating-feedback": {
    exportName: "FloatingFeedback",
    payloadType: "FloatingFeedbackReport",
  },
  "report-problem": {
    exportName: "ReportProblem",
    payloadType: "ProblemReport",
  },
  "error-feedback": {
    exportName: "ErrorPage",
    defaultExport: true,
    payloadType: "ErrorReport",
  },
  "was-this-helpful": { exportName: "WasThisHelpful", payloadType: null },
  "after-task-rating": { exportName: "AfterTaskRating", payloadType: null },
  "cancel-flow-survey": { exportName: "CancelFlowSurvey", payloadType: null },
};

const blockDefinitions: Array<
  Pick<BlockDocConfig, "name" | "slug" | "description" | "situationGroup">
> = [
  {
    name: "Floating feedback button",
    slug: "floating-feedback",
    description:
      "A feedback button that stays in the corner of every page and opens the feedback form.",
    situationGroup: "When something breaks",
  },
  {
    name: "Report a problem",
    slug: "report-problem",
    description:
      "A “Report a problem” button that opens the feedback form in a dialog.",
    situationGroup: "When something breaks",
  },
  {
    name: "Error page",
    slug: "error-feedback",
    description:
      "A Next.js error page that asks users what they were doing when your app broke.",
    situationGroup: "When something breaks",
  },
  {
    name: "Was this helpful?",
    slug: "was-this-helpful",
    description:
      "Thumbs up or down under a docs page, help article or AI answer.",
    situationGroup: "After something works",
  },
  {
    name: "After-task rating",
    slug: "after-task-rating",
    description:
      "An emoji rating that appears after checkout, onboarding or any finished task.",
    situationGroup: "After something works",
  },
  {
    name: "Cancel-flow survey",
    slug: "cancel-flow-survey",
    description:
      "A cancellation dialog that asks why users are leaving before they cancel.",
    situationGroup: "When someone leaves",
  },
];

export const blockDocs: BlockDocConfig[] = blockDefinitions.map((block) => ({
  ...block,
  kind: "Pattern",
  registryName: block.slug,
  props: blockProps[block.slug],
  ...blockExports[block.slug],
}));

export function getBlockDoc(slug: string) {
  return blockDocs.find((block) => block.slug === slug);
}

export function getBlockFiles(block: BlockDocConfig) {
  const item = registry.items.find(
    (candidate) => candidate.name === block.registryName,
  );
  if (!item) throw new Error(`Missing registry item: ${block.registryName}`);
  return item.files.map((file) => file.target);
}

/** The path a host imports the pattern from, using the shadcn `@/` alias. */
export function getBlockImportPath(block: BlockDocConfig) {
  const files = getBlockFiles(block);
  const file =
    files.find((target) => target.endsWith(`/${block.slug}.tsx`)) ?? files[0]!;
  return `@/${file.replace(/\.tsx$/, "")}`;
}
