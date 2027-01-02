import registry from "registry/registry.json";
import { REGISTRY_URL } from "registry/site.config";
import {
  primitiveDocs,
  type PrimitiveExample,
  type PrimitivePart,
} from "./emoji-feedback-docs";
import { npsDocs } from "./nps-docs";
import { surveyDocs } from "./survey-docs";

export {
  SITE_URL,
  REPOSITORY_URL,
  LEGAL_CONTACT_EMAIL,
} from "registry/site.config";
export const REGISTRY_BASE_URL = `${REGISTRY_URL}/r`;
export const namespaceConfig = JSON.stringify(
  {
    registries: { "@sentimeter": `${REGISTRY_BASE_URL}/{name}.json` },
  },
  null,
  2,
);
export const packageManagers = ["bun", "pnpm", "npm", "yarn"] as const;
export type PackageManager = (typeof packageManagers)[number];

// See CONTRIBUTING.md.
export type WidgetSlug =
  | "emoji-feedback"
  | "like-dislike"
  | "star-rating"
  | "nps"
  | "feedback-form"
  | "survey"
  | "response-feedback"
  | "toast-feedback"
  | "selection-feedback";

export type WidgetInstallMetadata = {
  slug: WidgetSlug;
  name: string;
  tabLabel: string;
  registryName: string;
  targetFiles: string[];
  widgetFiles: string[];
  sharedFolder: string;
  packageDependencies: string[];
  shadcnDependencies: string[];
};

export function getInstallCommands(registryName: string) {
  const url = `${REGISTRY_BASE_URL}/${registryName}.json`;
  return {
    bun: `bunx shadcn@latest add "${url}"`,
    pnpm: `pnpm dlx shadcn@latest add "${url}"`,
    npm: `npx shadcn@latest add "${url}"`,
    yarn: `yarn dlx shadcn@latest add "${url}"`,
  } satisfies Record<PackageManager, string>;
}

type RegistryItem = (typeof registry.items)[number];

function getRegistryItem(name: string): RegistryItem {
  const item = registry.items.find((candidate) => candidate.name === name);
  if (!item) throw new Error(`Missing registry item: ${name}`);
  return item;
}

function commonFolder(paths: string[]) {
  const [first, ...rest] = paths.map((path) => path.split("/").slice(0, -1));
  let depth = first!.length;
  for (const parts of rest) {
    while (parts.slice(0, depth).join("/") !== first!.slice(0, depth).join("/"))
      depth -= 1;
  }
  return `${first!.slice(0, depth).join("/")}/`;
}

// A block installs the feedback primitive it is built from, and Toast Feedback
// the Feedback Form it opens, so a file list follows registry dependencies on
// other Sentimeter items.
function withSentimeterDependencies(name: string): RegistryItem[] {
  const item = getRegistryItem(name);
  const nested = item.registryDependencies.flatMap((dependency) => {
    const dependencyName = /\/r\/([\w-]+)\.json$/.exec(dependency)?.[1];
    return dependencyName && dependencyName !== "feedback-system"
      ? withSentimeterDependencies(dependencyName)
      : [];
  });
  return [item, ...nested];
}

function getInstallMetadata(
  widget: Pick<WidgetDocConfig, "slug" | "name" | "registryName" | "tabLabel">,
): WidgetInstallMetadata {
  const items = withSentimeterDependencies(widget.registryName);
  const item = items[0]!;
  // A primitive such as Emoji Feedback is one components/ui file with no
  // shared folder.
  const usesShared = items.some((entry) =>
    entry.registryDependencies.some((dependency) =>
      dependency.endsWith("/feedback-system.json"),
    ),
  );
  const shared = usesShared
    ? getRegistryItem("feedback-system")
    : { files: [], dependencies: [], registryDependencies: [] };
  const widgetFiles = items.flatMap((entry) =>
    entry.files.map((file) => file.target),
  );
  const sharedFiles = shared.files.map((file) => file.target);
  return {
    slug: widget.slug,
    name: widget.name,
    tabLabel: widget.tabLabel,
    registryName: item.name,
    targetFiles: [...new Set([...widgetFiles, ...sharedFiles])],
    widgetFiles,
    sharedFolder: sharedFiles.length ? commonFolder(sharedFiles) : "",
    packageDependencies: [
      ...new Set([
        ...((shared.dependencies as readonly string[] | undefined) ?? []),
        ...items.flatMap((entry) => entry.dependencies ?? []),
      ]),
    ],
    shadcnDependencies: [
      ...new Set([
        ...(shared.registryDependencies as readonly string[]),
        ...items.flatMap((entry) => entry.registryDependencies),
      ]),
    ].filter((dependency) => !dependency.startsWith("http")),
  };
}

export type WidgetDocRow = {
  prop: string;
  type: string;
  defaultValue: string;
  description: string;
};

export type WidgetDocConfig = {
  slug: WidgetSlug;
  name: string;
  description: string;
  registryName: string;
  tabLabel: string;
  icon: "emoji" | "thumbs" | "star" | "nps";
  preview:
    | "emoji"
    | "thumbs"
    | "star"
    | "nps"
    | "form"
    | "survey"
    | "response"
    | "toast"
    | "selection";
  componentName:
    | "Feedback"
    | "Survey"
    | "FeedbackForm"
    | "ResponseFeedback"
    | "ToastFeedback"
    | "SelectionFeedback";
  example: WidgetDemoOptions;
  /** Variations in the preview, each with its exact code. */
  examples: WidgetExample[];
  usageSnippet: string;
  props: WidgetDocRow[];
  /** Page and Markdown prose for a block's payload and behavior. */
  guide?: WidgetGuide;
  /** A parts primitive: examples are code, and parts replace the props table. */
  primitive?: PrimitiveDoc;
  installMetadata: WidgetInstallMetadata;
};

export type PrimitiveDoc = {
  /** Plain strings so the docs page can hand them to client components. Card-only parts have no inline code. */
  previewCode: { card: string; inline?: string };
  backendCode: { card: string; inline?: string };
  examples: PrimitiveExample[];
  parts: PrimitivePart[];
  behavior: readonly string[];
  accessibility: string;
  /** What onSubmit receives. */
  payload: string;
  /** How the parts compose, for agents reading the Markdown. */
  usage: string;
};

export type WidgetGuide = {
  payload: string;
  behavior: readonly string[];
  composition: string;
  accessibility: string;
};

/** Card-only widgets, as the design-system specimens show them. */
export function isCardWidget(widget: Pick<WidgetDocConfig, "preview">) {
  return ["nps", "survey", "form"].includes(widget.preview);
}

export const localExampleNote =
  "Examples run locally. Nothing is sent or stored.";

export type WidgetDemoOptions = {
  layout: "stacked" | "inline";
  /** Read only by the design-system specimens' controls. */
  size?: "sm" | "default" | "md" | "lg";
  followUp?: "negative" | "always" | "never";
};

/** Props an example may set. Each one renders live and prints as code. */
export type WidgetExampleProps = {
  layout?: WidgetDemoOptions["layout"];
  title?: string;
  placeholder?: string;
  defaultKind?: "bug" | "idea" | "other";
  user?: { name?: string; email?: string };
  question?: string;
  responseId?: string;
  reasons?: readonly string[];
  message?: string;
  actionLabel?: string;
  detectDeadClicks?: boolean;
  editLabel?: string;
  reportLabel?: string;
  /** Host content the example renders in. Changes the code, not a prop. */
  scene?: "fetch" | "article";
};

/** Host content around the previews, shared by each preview and its code. */
export const exampleScenes = {
  answer: [
    "Run shadcn add with the component’s registry URL. The source lands in your components folder, ready to edit.",
    "It reads your theme tokens, so it matches the rest of your app.",
  ],
  simulateLabel: "Simulate a failed request",
  simulateError: "Request failed",
  saveLabel: "Save settings",
  saveError: "Save failed: 500",
  deadClickHint: "Or click the same empty spot three times quickly.",
  onceHint: "It shows once. Reset to show it again.",
  selectionHint: "Select any text in this paragraph.",
  selection:
    "Each component installs as source you own. It inherits your theme and saves through your own submit handler.",
  articleHint: "Select any text in this article.",
  article: {
    title: "Connect your backend",
    paragraphs: [
      "Pass a submit handler to save feedback. Without one, the component completes locally and nothing is sent.",
      "Resolve only after your server stores the payload. Throw to keep the component open for a retry.",
    ],
  },
} as const;

export type WidgetExample = {
  /** Short name for a choice shown beside Default in the preview. */
  previewLabel?: string;
  id: string;
  title: string;
  description: string;
  props: WidgetExampleProps;
};

const quote = (value: string) => JSON.stringify(value);

// Example props print in this order.
function exampleProps(props: WidgetExampleProps = {}) {
  const lines: string[] = [];
  if (props.title !== undefined) lines.push(`title=${quote(props.title)}`);
  if (props.question !== undefined)
    lines.push(`question=${quote(props.question)}`);
  if (props.placeholder !== undefined)
    lines.push(`placeholder=${quote(props.placeholder)}`);
  if (props.defaultKind !== undefined)
    lines.push(`defaultKind=${quote(props.defaultKind)}`);
  if (props.user)
    lines.push(
      `user={{ ${Object.entries(props.user)
        .map(([key, value]) => `${key}: ${quote(value)}`)
        .join(", ")} }}`,
    );
  if (props.responseId !== undefined)
    lines.push(`responseId=${quote(props.responseId)}`);
  if (props.reasons)
    lines.push(
      `reasons={[\n${props.reasons
        .map((reason) => `        ${quote(reason)},`)
        .join("\n")}\n      ]}`,
    );
  if (props.message !== undefined)
    lines.push(`message=${quote(props.message)}`);
  if (props.actionLabel !== undefined)
    lines.push(`actionLabel=${quote(props.actionLabel)}`);
  if (props.detectDeadClicks !== undefined)
    lines.push(`detectDeadClicks={${props.detectDeadClicks}}`);
  if (props.editLabel !== undefined)
    lines.push(`editLabel=${quote(props.editLabel)}`);
  if (props.reportLabel !== undefined)
    lines.push(`reportLabel=${quote(props.reportLabel)}`);
  return lines;
}

/** A block's usage, from its own file and the props an example sets. */
export function getUsageSnippet(
  widget: Pick<WidgetDocConfig, "registryName" | "componentName">,
  options?: WidgetExampleProps,
  submission: "local" | "custom" = "local",
) {
  const sourcePath = getRegistryItem(
    widget.registryName,
  ).files[0]!.target.replace(/\.tsx?$/, "");
  const props = [
    ...exampleProps(options),
    ...(submission === "custom" ? ["onSubmit={saveFeedback}"] : []),
  ];
  const type = `${widget.componentName}Submission`;
  const customSubmit =
    submission === "custom"
      ? `\n
// Implement /api/feedback in your app: validate and store it there.
async function saveFeedback(feedback: ${type}) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...feedback, page: window.location.pathname }),
  });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}`
      : "";

  const scene = options?.scene;
  const names = [
    widget.componentName,
    ...(widget.componentName === "ToastFeedback" ? ["reportProblem"] : []),
    ...(submission === "custom" ? [`type ${type}`] : []),
  ];
  const helper =
    scene === "fetch"
      ? `\n
async function saveSettings() {
  try {
    const response = await fetch("/api/settings", { method: "POST" });
    if (!response.ok) throw new Error(\`Save failed: \${response.status}\`);
  } catch (error) {
    reportProblem(error);
  }
}`
      : "";

  return `"use client";

import { ${names.join(", ")} } from "@/${sourcePath}";${customSubmit}${helper}

export function FeedbackExample() {
  return (
    ${snippetBody(widget.componentName, props, scene)}
  );
}`;
}

function element(
  name: string,
  props: string[],
  indent: number,
  children?: string,
) {
  const pad = " ".repeat(indent);
  const attrs = props.length
    ? `\n${pad}  ${props.join(`\n${pad}  `)}\n${pad}`
    : "";
  if (children === undefined)
    return attrs ? `<${name}${attrs}/>` : `<${name} />`;
  return `<${name}${attrs}>\n${children}\n${pad}</${name}>`;
}

function snippetBody(
  componentName: WidgetDocConfig["componentName"],
  props: string[],
  scene: WidgetExampleProps["scene"],
) {
  if (componentName === "SelectionFeedback") {
    const { article, selection } = exampleScenes;
    const children =
      scene === "article"
        ? `      <article>
        <h2>${article.title}</h2>
${article.paragraphs.map((paragraph) => `        <p>\n          ${paragraph}\n        </p>`).join("\n")}
      </article>`
        : `      <p>\n        ${selection}\n      </p>`;
    return element(componentName, props, 4, children);
  }
  if (componentName === "ToastFeedback") {
    const trigger =
      scene === "fetch"
        ? `<button type="button" onClick={saveSettings}>
        ${exampleScenes.saveLabel}
      </button>`
        : `<button
        type="button"
        onClick={() => reportProblem(new Error(${quote(exampleScenes.simulateError)}))}
      >
        ${exampleScenes.simulateLabel}
      </button>`;
    return `<>
      ${element(componentName, props, 6)}
      ${trigger}
    </>`;
  }
  return element(componentName, props, 4);
}

const row = (
  prop: string,
  type: string,
  defaultValue: string,
  description: string,
): WidgetDocRow => ({ prop, type, defaultValue, description });

const classNameRow = row(
  "className",
  "string",
  "-",
  "Additional class names applied to the root.",
);

const formGuide: WidgetGuide = {
  payload:
    'onSubmit receives { value, label, tone, note, choices, name, email }: value is "bug" (negative), "idea" or "other" (both neutral). note, name and email are trimmed, and name and email are empty when left out. Throw to show the error and Retry.',
  behavior: [
    "The card opens with Bug picked; Idea and Other are one click away. The message is always open, and its prompt follows the pick: What happened, and what did you expect? for a bug, What would make it better? for an idea. Send waits for a message. Cancel clears the draft back to Bug, and also calls onClose when you pass it.",
    "Name and email come after the message and are optional. Pass user with the signed-in person's name and email, and the two fields become a Sending as line, so nobody retypes who they are.",
    "While sending, the card locks and Send shows a spinner. If onSubmit throws, the error appears under the note and Send becomes Retry; the text is kept. After a successful send, Got it. We read every message. replaces the card. With onClose, a close button sits in the corner, for a popover, dialog or toast; it waits while a report is sending.",
  ],
  composition:
    "Feedback Form is a pattern: one file, built from the feedback primitive's parts (FeedbackChoices with icons and words, an always-open FeedbackNote, FeedbackSend and FeedbackThanks) plus two shadcn Inputs. Edit the kinds, prompts, fields or thank-you in the file itself.",
  accessibility:
    "The kinds are native radios in a radiogroup named by the title. The note is named Note and its prompt follows the pick. Name and Email keep visible labels and fill from autocomplete. Every target is at least 44px tall, and the card fits a 288px container.",
};

const responseGuide: WidgetGuide = {
  payload:
    "onSubmit receives { helpful: boolean, reasons: string[], note: string, responseId?: string }. Thumbs up sends helpful: true with no reasons; thumbs down sends helpful: false with the reasons in the order they were picked and the trimmed note.",
  behavior: [
    "Thumbs up sends at once and shows Thanks for the feedback. Thumbs down sends nothing yet: the bar opens What went wrong? with the reasons as chips, several of which can be picked, and an optional note. Send waits for a reason; Cancel goes back to the thumbs.",
    "While sending, the bar locks and shows a spinner. If onSubmit throws, the error appears with Retry, and the reasons and note are kept.",
  ],
  composition:
    "Response Feedback is a pattern built from the feedback primitive's inline bar: FeedbackThumbs with submitOnPick, then FeedbackOptions as chips with a note. It sits under your answer beside your own Copy and Regenerate buttons, and wraps its chips in a narrow chat column.",
  accessibility:
    "The thumbs are native radios named Yes and No in a group named by the question. Thumbs down moves focus to the first reason; Cancel returns it to thumbs down. Reasons are checkboxes, and every target is at least 44px tall.",
};

const toastGuide: WidgetGuide = {
  payload:
    "onSubmit receives the Feedback Form's { value, label, tone, note, choices }, plus error?: { name: string, message: string }. error comes from reportProblem(error): an Error sends its name and message (up to 300 characters); any other value is sent as name Error with its text. A toast raised by dead clicks attaches no error.",
  behavior: [
    "Mount ToastFeedback once, near your app root. Call reportProblem(error?) from anywhere after a failed request or action. With detectDeadClicks on, three clicks within one second on the same thing that does nothing also raise it; clicks on links, buttons, fields, and the toast don't count.",
    "The toast appears at most once per browser session, tracked in sessionStorage under sentimeter:toast-feedback-shown; without storage, once per page load. It asks Something not working? with Tell us and Dismiss. Tell us opens the Feedback Form card with Bug picked and the error attached. Escape, Dismiss, or Close feedback hides it and returns focus to where the person was. A report still sending stays open so a failure can be retried; after the thank-you, the card closes about 2 seconds later.",
  ],
  composition:
    "The toast and the card sit in a fixed container 16px from the bottom right, 21rem wide from the sm breakpoint and full width with 16px insets below it. The toast is one row on the feedback card's quiet surface; the card is the Feedback Form pattern, installed with it.",
  accessibility:
    "The toast row is a polite status, so screen readers hear it without focus moving. Tell us moves focus to the note. Dismiss and Close feedback are named icon buttons with 44px hit areas, and Escape closes either state.",
};

const selectionGuide: WidgetGuide = {
  payload:
    'onSubmit receives { kind: "edit" | "report", quote: string, note: string }. The quote is the selected text with whitespace collapsed, cut to 1000 characters; note is trimmed and empty when skipped.',
  behavior: [
    "Select text inside the wrapped content and a bar with Suggest edit and Report appears above it, or below it on touch screens, where the system menu sits above. Selections that leave the content, or sit in fields, editable regions, or the component itself, are ignored. Pressing a bar button keeps the selection.",
    "Both actions open the feedback card with the quote attached above the note. Suggest edit needs a suggestion before Send; a report's note is optional. Cancel or Escape closes without sending. Success shows Thanks. We'll take a look. and closes about 2 seconds later. A request still sending keeps the card open, and a failure keeps the note for Retry.",
  ],
  composition:
    "The bar and card open as a manual popover in the browser's top layer, so a host's overflow or stacking can't clip them, while they stay inside the wrapper in the DOM for modals and focus traps. The card is the feedback primitive's card, up to 21rem wide, 8px from the viewport edges; its title, quote and note share the card's 12px edge.",
  accessibility:
    "The bar has role toolbar and is named Feedback on selection. The card is a dialog named by the chosen action, and opening it moves focus to the note. Closing returns focus to where it was, or to the wrapper.",
};

const widgetDefinitions: Record<
  WidgetSlug,
  Omit<WidgetDocConfig, "installMetadata" | "usageSnippet">
> = {
  "emoji-feedback": {
    slug: "emoji-feedback",
    name: "Emoji Feedback",
    description:
      "A five-face feedback primitive for React and shadcn/ui, built from parts you place yourself. One file in components/ui.",
    registryName: "feedback",
    tabLabel: "Emoji",
    icon: "emoji",
    preview: "emoji",
    componentName: "Feedback",
    examples: [],
    example: { layout: "stacked" },
    props: [],
    primitive: primitiveDocs("faces"),
  },
  "like-dislike": {
    slug: "like-dislike",
    name: "Like / Dislike",
    description:
      "Thumbs up and down for React and shadcn/ui, built from the same parts as Emoji Feedback. One file in components/ui.",
    registryName: "feedback",
    tabLabel: "Thumbs",
    icon: "thumbs",
    preview: "thumbs",
    componentName: "Feedback",
    examples: [],
    example: { layout: "stacked" },
    props: [],
    primitive: primitiveDocs("thumbs"),
  },
  "star-rating": {
    slug: "star-rating",
    name: "Star Rating",
    description:
      "A 1–5 star rating for React and shadcn/ui, built from the same parts as Emoji Feedback. One file in components/ui.",
    registryName: "feedback",
    tabLabel: "Stars",
    icon: "star",
    preview: "star",
    componentName: "Feedback",
    examples: [],
    example: { layout: "stacked" },
    props: [],
    primitive: primitiveDocs("stars"),
  },
  nps: {
    slug: "nps",
    name: "NPS",
    description:
      "An NPS survey component (0–10) for React and shadcn/ui, built from the same parts as Emoji Feedback. Every score opens a note whose prompt follows the score. One file in components/ui.",
    registryName: "feedback",
    tabLabel: "NPS",
    icon: "nps",
    preview: "nps",
    componentName: "Feedback",
    examples: [],
    example: { layout: "stacked" },
    props: [],
    primitive: npsDocs(),
  },
  "feedback-form": {
    slug: "feedback-form",
    name: "Feedback Form",
    description:
      "A feedback form for React and shadcn/ui: Bug, Idea or Other, a message, then an optional name and email. Built from the feedback primitive's parts.",
    registryName: "feedback-form",
    tabLabel: "Form",
    icon: "emoji",
    preview: "form",
    componentName: "FeedbackForm",
    examples: [
      {
        id: "bug",
        previewLabel: "Bug report",
        title: "A bug report",
        description: "Change the title and the note's prompt.",
        props: {
          title: "Report a bug",
          placeholder: "What did you expect to happen?",
        },
      },
      {
        id: "signed-in",
        previewLabel: "Signed in",
        title: "A signed-in person",
        description:
          "Pass the person you already know, and the form skips name and email.",
        props: {
          user: { name: "Priya Raman", email: "priya@northwind.dev" },
        },
      },
    ],
    example: { layout: "stacked" },
    props: [
      row(
        "onSubmit",
        "(feedback: FeedbackFormSubmission) => void | Promise<void>",
        "-",
        'Saves { value, label, tone, note, choices, name, email }: value is "bug" (negative), "idea" or "other" (both neutral). Throw to show the error and Retry. Without it, nothing is sent or stored.',
      ),
      row(
        "user",
        "{ name?: string; email?: string }",
        "-",
        "The signed-in person. Replaces the Name and Email fields with a Sending as line, and sends these instead.",
      ),
      row(
        "contact",
        "boolean",
        "true",
        "Pass false to leave out Name and Email.",
      ),
      row("title", "ReactNode", '"Send feedback"', "Heading above the kinds."),
      row(
        "placeholder",
        "string",
        "Follows the pick",
        "Replaces the note's prompt, which otherwise follows Bug, Idea or Other.",
      ),
      row(
        "defaultKind",
        '"bug" | "idea" | "other"',
        '"bug"',
        "The kind picked when the form opens.",
      ),
      row(
        "onClose",
        "() => void",
        "-",
        "Shows a close button in the corner, for a popover, dialog or toast.",
      ),
      row(
        "thanks",
        "ReactNode",
        '"Got it. We read every message."',
        "Shown after a successful send.",
      ),
      row(
        "autoFocus",
        "boolean",
        "false",
        "Focuses the note when the card appears.",
      ),
      row("disabled", "boolean", "false", "Locks the card."),
      classNameRow,
    ],
    guide: formGuide,
  },
  survey: {
    slug: "survey",
    name: "Survey",
    description:
      "A multi-step survey component for React and shadcn/ui. One question at a time in one card, built from the feedback parts, saved together at Finish. One file in components/ui.",
    registryName: "survey",
    tabLabel: "Survey",
    icon: "emoji",
    preview: "survey",
    componentName: "Survey",
    examples: [],
    example: { layout: "stacked" },
    props: [],
    primitive: surveyDocs(),
  },
  "response-feedback": {
    slug: "response-feedback",
    name: "Response Feedback",
    description:
      "Thumbs up/down for AI and chat answers, for React and shadcn/ui. Thumbs up sends at once; thumbs down asks why with reason chips.",
    registryName: "response-feedback",
    tabLabel: "Response",
    icon: "thumbs",
    preview: "response",
    componentName: "ResponseFeedback",
    examples: [
      {
        id: "reasons",
        previewLabel: "Reasons",
        title: "Your own reasons",
        description:
          "Pass the reasons that fit your answers. Thumbs down shows them as chips above the note.",
        props: {
          reasons: ["Wrong answer", "Out of date", "Missing a source", "Other"],
        },
      },
      {
        id: "response-id",
        previewLabel: "Answer ID",
        title: "Tie the vote to an answer",
        description:
          "Pass your id for the answer. It is sent with the vote, so you can find the answer later.",
        props: { responseId: "msg_42" },
      },
    ],
    example: { layout: "stacked" },
    props: [
      row(
        "onSubmit",
        "(feedback: ResponseFeedbackSubmission) => void | Promise<void>",
        "-",
        "Saves { helpful, reasons, note, responseId }. Throw to show the error and Retry. Without it, nothing is sent or stored.",
      ),
      row(
        "responseId",
        "string",
        "-",
        "Your id for the answer, sent with the vote as responseId.",
      ),
      row(
        "question",
        "string",
        '"Was this helpful?"',
        "The question beside the thumbs.",
      ),
      row(
        "reasons",
        "readonly string[]",
        "Five reasons",
        "Chips offered after thumbs down; several can be picked. Defaults are Not accurate, Didn’t follow instructions, Too long, Unsafe, and Other.",
      ),
      row("disabled", "boolean", "false", "Locks the thumbs and reasons."),
      classNameRow,
    ],
    guide: responseGuide,
  },
  "toast-feedback": {
    slug: "toast-feedback",
    name: "Toast Feedback",
    description:
      "A once-per-session toast for React and shadcn/ui. After a failure it asks “Something not working?” and opens the Feedback Form card with the error attached.",
    registryName: "toast-feedback",
    tabLabel: "Toast",
    icon: "emoji",
    preview: "toast",
    componentName: "ToastFeedback",
    examples: [
      {
        id: "fetch",
        previewLabel: "Failed request",
        title: "Report a failed request",
        description:
          "Call reportProblem in your catch block. The report carries the error’s name and message.",
        props: { scene: "fetch" },
      },
      {
        id: "no-dead-clicks",
        title: "Only when you report it",
        description:
          "Turn off dead-click detection, so the toast appears only after reportProblem.",
        props: { detectDeadClicks: false },
      },
      {
        id: "words",
        title: "Your own words",
        description: "Set the toast’s question and its button.",
        props: { message: "Did something go wrong?", actionLabel: "Report it" },
      },
    ],
    example: { layout: "stacked" },
    props: [
      row(
        "onSubmit",
        "(feedback: ToastFeedbackSubmission) => void | Promise<void>",
        "-",
        "Saves the Feedback Form's { value, label, tone, note, choices } plus the reported error. Throw to show the error and Retry. Without it, nothing is sent or stored.",
      ),
      row(
        "detectDeadClicks",
        "boolean",
        "true",
        "Offers the toast after three clicks within one second on the same spot that does nothing. Clicks on links, buttons, fields, and the toast don't count.",
      ),
      row(
        "message",
        "string",
        '"Something not working?"',
        "Question shown in the toast.",
      ),
      row(
        "actionLabel",
        "string",
        '"Tell us"',
        "Button in the toast that opens the card.",
      ),
      row(
        "title",
        "string",
        '"What happened?"',
        "The card's title once the toast opens it.",
      ),
      row(
        "placeholder",
        "string",
        "Follows the pick",
        "Replaces the note's prompt in the card.",
      ),
      row(
        "className",
        "string",
        "-",
        "Additional class names applied to the toast container.",
      ),
    ],
    guide: toastGuide,
  },
  "selection-feedback": {
    slug: "selection-feedback",
    name: "Selection Feedback",
    description:
      "Text selection feedback for React and shadcn/ui. Select text to suggest an edit or report it, with the quote attached.",
    registryName: "selection-feedback",
    tabLabel: "Selection",
    icon: "emoji",
    preview: "selection",
    componentName: "SelectionFeedback",
    examples: [
      {
        id: "labels",
        previewLabel: "Labels",
        title: "Your own labels",
        description: "Rename the two actions on the bar.",
        props: { editLabel: "Suggest a fix", reportLabel: "Flag" },
      },
      {
        id: "article",
        previewLabel: "Article",
        title: "Inside an article",
        description:
          "Wrap a whole article. A selection can cross the heading and paragraphs, as long as it stays inside.",
        props: { scene: "article" },
      },
    ],
    example: { layout: "stacked" },
    props: [
      row(
        "onSubmit",
        "(feedback: SelectionFeedbackSubmission) => void | Promise<void>",
        "-",
        "Saves { kind, quote, note }. Throw to show the error and Retry. Without it, nothing is sent or stored.",
      ),
      row(
        "children",
        "ReactNode",
        "-",
        "Content people can select from. A selection must start and end inside it.",
      ),
      row(
        "editLabel",
        "string",
        '"Suggest edit"',
        "Bar action that opens a suggested change. It also titles the card.",
      ),
      row(
        "reportLabel",
        "string",
        '"Report"',
        "Bar action that opens a report. It also titles the card.",
      ),
      row(
        "thanks",
        "ReactNode",
        '"Thanks. We’ll take a look."',
        "Shown before the card closes about 2 seconds later.",
      ),
      row(
        "disabled",
        "boolean",
        "false",
        "Hides the bar and ignores new selections.",
      ),
      row(
        "className",
        "string",
        "-",
        "Additional class names applied to the wrapping element.",
      ),
    ],
    guide: selectionGuide,
  },
};

export const widgetDocs: WidgetDocConfig[] = Object.values(
  widgetDefinitions,
).map((widget) => ({
  ...widget,
  usageSnippet: widget.primitive
    ? widget.primitive.previewCode.card
    : getUsageSnippet(widget),
  installMetadata: getInstallMetadata(widget),
}));

export function getWidgetDoc(slug: string) {
  return widgetDocs.find((widget) => widget.slug === slug);
}
