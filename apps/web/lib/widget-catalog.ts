import registry from "registry/registry.json";
import type {
  WidgetFollowUp,
  WidgetLayout,
  WidgetSize,
} from "@workspace/widgets";
import { REGISTRY_URL } from "registry/site.config";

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

// Toast Feedback installs the Feedback Form it opens, so its file list follows
// registry dependencies on other Sentimeter items.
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
  const shared = getRegistryItem("feedback-system");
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
    sharedFolder: commonFolder(sharedFiles),
    packageDependencies: [
      ...new Set([
        ...(shared.dependencies ?? []),
        ...items.flatMap((entry) => entry.dependencies ?? []),
      ]),
    ],
    shadcnDependencies: [
      ...new Set([
        ...shared.registryDependencies,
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
    | "EmojiFeedback"
    | "LikeDislike"
    | "StarRating"
    | "NpsScore"
    | "FeedbackForm"
    | "Survey"
    | "ResponseFeedback"
    | "ToastFeedback"
    | "SelectionFeedback";
  example: WidgetDemoOptions;
  /** Variations shown under the preview, each with its exact code. */
  examples: WidgetExample[];
  installSnippet: string;
  usageSnippet: string;
  props: WidgetDocRow[];
  /** Page and Markdown prose for widgets outside the rating, form, and survey families. */
  guide?: WidgetGuide;
  installMetadata: WidgetInstallMetadata;
};

export type WidgetGuide = {
  payload: string;
  behavior: readonly string[];
  composition: string;
  accessibility: string;
};

const ratingComponents: readonly WidgetDocConfig["componentName"][] = [
  "EmojiFeedback",
  "LikeDislike",
  "StarRating",
  "NpsScore",
];

/** Ratings share layout, followUp, size, and the compound parts. */
export function isRatingWidget(widget: Pick<WidgetDocConfig, "componentName">) {
  return ratingComponents.includes(widget.componentName);
}

/** Widgets that stand alone as a card, as the design-system specimens show them. */
export function isCardWidget(widget: Pick<WidgetDocConfig, "guide">) {
  return !widget.guide;
}

export const localExampleNote =
  "Examples run locally. Nothing is sent or stored.";

export type WidgetDemoOptions = {
  layout: WidgetLayout;
  size: WidgetSize;
  followUp: WidgetFollowUp;
};

/** Props an example may set. Each one renders live and prints as code. */
export type WidgetExampleProps = {
  layout?: WidgetLayout;
  followUp?: WidgetFollowUp;
  title?: string;
  description?: string;
  glyphs?: readonly string[];
  glyph?: { glyph: string; label: string };
  placeholder?: string;
  options?: readonly { label: string; value: string }[];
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
    "Run shadcn add with the component’s registry URL. The source lands in components/sentimeter, ready to edit.",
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
    "Each widget installs as source you own. It inherits your theme and saves through your own submit handler.",
  articleHint: "Select any text in this article.",
  article: {
    title: "Connect your backend",
    paragraphs: [
      "Pass a submit handler to save feedback. Without one, the widget completes locally and nothing is sent.",
      "Resolve only after your server stores the payload. Throw to keep the widget open for a retry.",
    ],
  },
} as const;

export type WidgetExample = {
  id: string;
  title: string;
  description: string;
  props: WidgetExampleProps;
};

const quote = (value: string) => JSON.stringify(value);

// Example props print in this order, after the preview's own options.
function exampleProps(props: WidgetExampleProps = {}) {
  const lines: string[] = [];
  if (props.title !== undefined) lines.push(`title=${quote(props.title)}`);
  if (props.description !== undefined)
    lines.push(`description=${quote(props.description)}`);
  if (props.placeholder !== undefined)
    lines.push(`placeholder=${quote(props.placeholder)}`);
  if (props.glyphs)
    lines.push(`glyphs={[${props.glyphs.map(quote).join(", ")}]}`);
  if (props.glyph)
    lines.push(
      `glyph={{ glyph: ${quote(props.glyph.glyph)}, label: ${quote(props.glyph.label)} }}`,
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
  if (props.options)
    lines.push(
      `options={[\n${props.options
        .map(
          (option) =>
            `        { label: ${quote(option.label)}, value: ${quote(option.value)} },`,
        )
        .join("\n")}\n      ]}`,
    );
  return lines;
}

export function getUsageSnippet(
  widget: Pick<WidgetDocConfig, "registryName" | "componentName" | "example">,
  options?: Partial<WidgetDemoOptions> & WidgetExampleProps,
  submission: "local" | "custom" = "local",
) {
  const { size, layout, followUp } = {
    ...widget.example,
    ...options,
  };
  const rating = isRatingWidget(widget);
  const props = [
    ...(rating && layout !== "stacked" ? [`layout="${layout}"`] : []),
    ...(rating && size !== "default" ? [`size="${size}"`] : []),
    ...(rating && followUp !== "negative" ? [`followUp="${followUp}"`] : []),
    ...exampleProps(options),
    ...(submission === "custom" ? ["submit={saveFeedback}"] : []),
  ];
  const customSubmit =
    submission === "custom"
      ? `\nimport type { WidgetSubmit } from "@/components/sentimeter/feedback-system";

// Implement /api/feedback in your app: validate and persist the payload there.
const saveFeedback: WidgetSubmit = async (payload) => {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
};\n`
      : "";

  const sourcePath = getRegistryItem(
    widget.registryName,
  ).files[0]!.target.replace(/\.tsx?$/, "");
  const scene = options?.scene;
  const imports =
    widget.componentName === "ToastFeedback"
      ? "ToastFeedback, reportProblem"
      : widget.componentName;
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

import { ${imports} } from "@/${sourcePath}";${customSubmit}${helper}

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

export function getCompoundSnippet(widget: WidgetDocConfig) {
  if (!isRatingWidget(widget)) return getUsageSnippet(widget);
  const ratingVariant = widget.preview === "star" ? "stars" : widget.preview;
  const title =
    widget.preview === "nps"
      ? "How likely are you to recommend us?"
      : "How was your experience?";
  const placeholder =
    widget.preview === "nps"
      ? "What would make it better?"
      : "What went wrong?";
  return `"use client";

import {
  FeedbackDescription, FeedbackFooter, FeedbackInput, FeedbackRating,
  FeedbackResponse, FeedbackTitle, FeedbackWidget,
} from "@/components/sentimeter/feedback-system";

export function FeedbackExample() {
  return (
    <FeedbackWidget widgetType="${widget.preview}" followUp="negative">
      <div data-slot="feedback-header" className="flex flex-col gap-1">
        <FeedbackTitle>${title}</FeedbackTitle>
        <FeedbackDescription>Your feedback helps us improve.</FeedbackDescription>
      </div>
      <FeedbackResponse>
        <FeedbackRating variant="${ratingVariant}" />
        <FeedbackInput placeholder="${placeholder}" />
      </FeedbackResponse>
      <FeedbackFooter submitLabel="Send" />
    </FeedbackWidget>
  );
}`;
}

const sharedProps: WidgetDocRow[] = [
  {
    prop: "location",
    type: "string",
    defaultValue: '"/"',
    description: "Stable route or identifier included in the submit payload.",
  },
  {
    prop: "disabled",
    type: "boolean",
    defaultValue: "false",
    description: "Disables selection and submission interactions.",
  },
  {
    prop: "className",
    type: "string",
    defaultValue: "-",
    description: "Additional class names applied to the root widget.",
  },
  {
    prop: "style",
    type: "FeedbackStyle",
    defaultValue: "-",
    description:
      "Inline styles and typed --feedback-* token overrides, scoped to this widget. No global theme changes.",
  },
  {
    prop: "layout",
    type: '"stacked" | "inline"',
    defaultValue: '"stacked"',
    description:
      "Stacked is the card. Inline is a one-line bar that opens after a choice and collapses when done; it shows the title but not the description.",
  },
  {
    prop: "title",
    type: "ReactNode",
    defaultValue: '"Rate your experience" / "Was this helpful?"',
    description: "Main heading rendered above the rating control.",
  },
  {
    prop: "description",
    type: "ReactNode",
    defaultValue: "-",
    description: "Optional supporting text below the title.",
  },
  {
    prop: "followUp",
    type: '"negative" | "always" | "never"',
    defaultValue: '"negative"',
    description:
      '"negative" asks for optional text after a negative pick; "always" asks after every pick; "never" submits every pick immediately.',
  },
  {
    prop: "submitLabel",
    type: "string",
    defaultValue: '"Send"',
    description: "Label used for the submit action.",
  },
  {
    prop: "showCancel",
    type: "boolean",
    defaultValue: "true",
    description:
      "Shows Cancel beside Send during follow-up. Cancel clears the unsent choice and comment.",
  },
  {
    prop: "cancelLabel",
    type: "string",
    defaultValue: '"Cancel"',
    description: "Label used for the Cancel action.",
  },
  {
    prop: "thankYouMessage",
    type: "ReactNode",
    defaultValue: "Fits the outcome",
    description:
      'Persistent message shown after a successful submission, such as "Glad it worked!" or "Thanks, we\'ll look into it." after a note. In the stacked card it replaces the whole card at its idle height.',
  },
  {
    prop: "thankYouDescription",
    type: "ReactNode",
    defaultValue: "Fits the outcome",
    description:
      'Quieter line under the thank-you in the stacked card, such as "Your note went straight to the team."',
  },
  {
    prop: "size",
    type: '"sm" | "default" | "md" | "lg"',
    defaultValue: '"default"',
    description: "Controls the overall widget scale.",
  },
  {
    prop: "closeButton",
    type: "boolean",
    defaultValue: "false",
    description: "Shows a close button that dismisses the whole widget.",
  },
  {
    prop: "submit",
    type: "WidgetSubmit<RatingPayload>",
    defaultValue: "-",
    description:
      "Custom async handler receiving widgetType, value, optional text, and location. Without a handler, submission completes locally.",
  },
  {
    prop: "onSelect",
    type: "(value: number) => void",
    defaultValue: "-",
    description: "Fires when a rating is selected.",
  },
  {
    prop: "onStateChange",
    type: "(state: WidgetState) => void",
    defaultValue: "-",
    description: "Called when the widget machine changes state.",
  },
  {
    prop: "onSubmitStart",
    type: "(payload: RatingPayload) => void",
    defaultValue: "-",
    description: "Fires right before submission begins.",
  },
  {
    prop: "onSubmitSuccess",
    type: "(payload: RatingPayload) => void",
    defaultValue: "-",
    description: "Fires after a successful submission.",
  },
  {
    prop: "onSubmitError",
    type: "(error: unknown, payload: RatingPayload) => void",
    defaultValue: "-",
    description:
      "Fires with the original thrown error and payload when submission fails.",
  },
  {
    prop: "onReset",
    type: "() => void",
    defaultValue: "-",
    description: "Fires when Cancel clears an unsent choice.",
  },
  {
    prop: "onCancel",
    type: "() => void",
    defaultValue: "-",
    description: "Fires when the close button dismisses the widget.",
  },
];

function propsForTitle(title: string) {
  return sharedProps.map((row) =>
    row.prop === "title"
      ? {
          ...row,
          defaultValue: JSON.stringify(title),
        }
      : row,
  );
}

export const feedbackFormContextDescription =
  "FeedbackForm collects the page URL without its query string or hash (origin and pathname), the pathname as route, browser and OS family inferred from navigator.userAgent, and window.innerWidth/innerHeight in CSS pixels. Unknown browser or OS families use Unknown. The muted line previews the route, browser, OS, and viewport after mount; context is sampled again at each submit attempt. It collects no user-agent string, versions, console errors, screenshots, or categories. Without submit, nothing is sent or stored.";

export const feedbackFormCompletionDescription =
  "Send is disabled for empty or whitespace-only text. A successful submission replaces the field with Got it. Sorry about that. and We read every message. The thank-you stays mounted. onDone fires once about 2 seconds after it appears, so a host can close its popover, dialog, or sheet. Unmounting cancels the pending callback. A failed submission retains the text and offers Try again.";

export const surveyOptionsDescription =
  "Pass options as readonly { label: string, value: string, notePlaceholder?: string } pairs with unique values. Defaults are Too expensive (too-expensive), Something didn't work (not-working), Missing a feature I need (missing-feature), Switching to another tool (switching), and Other (other). Each reason opens an optional note: What would make it worth the price?, What didn't work?, What's missing?, What are you switching to?, or Tell us more. Screen readers hear each prompt followed by (optional). Set notePlaceholder on a reason to replace its prompt; custom reasons default to Tell us more.";

export const surveyCompletionDescription =
  "Pick one reason, then optionally add a note. Changing the reason clears the previous note. Send stays disabled until a reason is picked. Skip calls onSkip without submitting, resetting, or showing a thank-you; the host decides whether to dismiss its container. Skip appears only when onSkip is passed, works before or after a pick, and is disabled while submitting. Send includes the chosen reason value and any non-empty trimmed note. Success shows Thanks for telling us. persistently; onDone fires once about 2 seconds later. Unmounting cancels the pending callback. Errors retain the selected reason and note for retry. Survey collects no page or device context.";

type Payload =
  "FormPayload" | "SurveyPayload" | "ResponsePayload" | "SelectionPayload";

const submissionRows = [
  "onStateChange",
  "onSubmitStart",
  "onSubmitSuccess",
  "onSubmitError",
];

function sharedRows(
  names: string[],
  payload: Payload,
  descriptions: Record<string, string> = {},
) {
  return sharedProps
    .filter((row) => names.includes(row.prop))
    .map((row) => ({
      ...row,
      type: row.type.replace("RatingPayload", payload),
      description: descriptions[row.prop] ?? row.description,
    }));
}

const formProps = (payload: "FormPayload" | "SurveyPayload") =>
  sharedRows(
    [
      "location",
      "disabled",
      "className",
      "style",
      "submitLabel",
      ...submissionRows,
    ],
    payload,
  );

const responseGuide: WidgetGuide = {
  payload:
    'The submit payload is { widgetType: "response", location: string, value: 0 | 1, responseId?: string, reason?: string, text?: string }. Good is 1 and Bad is 0. reason and text come only with Bad; text is trimmed and omitted when empty.',
  behavior: [
    "Good sends at once. Bad opens What went wrong? with the reasons as toggles and an optional Tell us more note; Send stays disabled until a reason is picked or a note is typed. Cancel clears the unsent vote and returns focus to Bad.",
    "After success only the chosen thumb stays, beside Thanks for the feedback, and the vote is final. A failed Good shows Couldn't send. Pick again to retry. A failed Bad keeps the reason and note and offers Try again.",
  ],
  composition:
    "Response Feedback has no card, layout, or follow-up options. The thumbs are 32px icons with a 44px hit area, sized to sit beside your own Copy and Regenerate buttons. The reason panel uses the shared surface, response well, and Cancel and Send pair.",
  accessibility:
    "The thumbs sit in a group named Rate this response, are named Good response and Bad response, and use aria-pressed. Opening the reason panel moves focus to the first reason; reasons are toggle buttons with aria-pressed.",
};

const toastGuide: WidgetGuide = {
  payload:
    'The form\'s submit payload is { widgetType: "form", location: string, text: string, context?: { url: string, route: string, browser: string, os: string, viewport: { width: number, height: number } }, error?: { name: string, message: string } }. error comes from reportProblem(error): an Error sends its name and message (up to 300 characters); any other value is sent as name Error with its text. A toast raised by dead clicks attaches no error.',
  behavior: [
    "Mount ToastFeedback once, near your app root. Call reportProblem(error?) from anywhere after a failed request or action. With detectDeadClicks on, three clicks within one second on the same thing that does nothing also raise it; clicks on links, buttons, fields, and the toast don't count.",
    "The toast appears at most once per browser session, tracked in sessionStorage under sentimeter:toast-feedback-shown; without storage, once per page load. It asks Something not working? with Tell us and Dismiss. Tell us opens the Feedback Form with the error attached. Escape, Dismiss, or Close feedback hides it and returns focus to where the user was. A report still sending stays open so a failure can be retried; after Got it. Sorry about that. the form closes about 2 seconds later.",
  ],
  composition:
    "The toast and the form sit in a fixed container 16px from the bottom right, 23rem wide from the sm breakpoint and full width with 16px insets below it. The toast is one row on the shared surface; the form is the Feedback Form card with a close button.",
  accessibility:
    "The toast row is a polite status, so screen readers hear it without focus moving. Tell us moves focus to the form's text field. Dismiss and Close feedback are named icon buttons with 44px hit areas, and Escape closes either state.",
};

const selectionGuide: WidgetGuide = {
  payload:
    'The submit payload is { widgetType: "selection", location: string, kind: "edit" | "report", quote: string, text?: string }. The quote is the selected text with whitespace collapsed, cut to 1000 characters. text is trimmed and omitted when empty.',
  behavior: [
    "Select text inside the wrapped content and a toolbar with Suggest edit and Report appears above it, or below it on touch screens, where the system menu sits above. Selections that leave the content, or sit in fields, editable regions, or the widget itself, are ignored. Pressing a toolbar button keeps the selection.",
    "Both actions open a panel with the quote. Suggest edit asks for a Suggested change and needs text before Send; Report asks What's wrong? and the note is optional. Cancel or Escape closes without sending. Success shows Thanks. We'll take a look. and closes about 2 seconds later. A request still sending keeps the panel open, and a failure keeps the note for Try again.",
  ],
  composition:
    "The toolbar and panel open as a manual popover in the browser's top layer, so a host's overflow or stacking can't clip them, while they stay inside the wrapper in the DOM for modals and focus traps. The panel is up to 20rem wide and keeps 8px from the viewport edges.",
  accessibility:
    "The toolbar has role toolbar and is named Feedback on selection. The panel is a dialog named by the chosen action, and opening it moves focus to its text field. Closing returns focus to where it was, or to the wrapper.",
};

const widgetDefinitions: Record<
  WidgetSlug,
  Omit<WidgetDocConfig, "installMetadata" | "installSnippet" | "usageSnippet">
> = {
  "emoji-feedback": {
    slug: "emoji-feedback",
    name: "Emoji Feedback",
    description:
      "An emoji rating component for React and shadcn/ui. A sad face asks what went wrong; a happy face says thanks.",
    registryName: "emoji-feedback",
    tabLabel: "Emoji",
    icon: "emoji",
    preview: "emoji",
    componentName: "EmojiFeedback",
    examples: [
      {
        id: "inline",
        title: "Inline",
        description:
          "A one-line bar for the end of an article or answer. A sad face opens a note; a happy face sends at once.",
        props: { layout: "inline", title: "Was this helpful?" },
      },
      {
        id: "inline-note",
        title: "Inline with a note every time",
        description:
          "Every face opens the note box, so people can always say why.",
        props: {
          layout: "inline",
          followUp: "always",
          title: "Was this helpful?",
        },
      },
      {
        id: "always",
        title: "Ask for a note after every pick",
        description: "Happy faces open the note box too.",
        props: { followUp: "always" },
      },
      {
        id: "never",
        title: "Send every pick at once",
        description: "No note box. Each face sends straight away.",
        props: { followUp: "never" },
      },
      {
        id: "glyphs",
        title: "Your own faces",
        description:
          "Pass five glyphs, worst to best. Emoji, icons, and images all work.",
        props: { glyphs: ["😡", "🙁", "😐", "🙂", "🤩"] },
      },
      {
        id: "question",
        title: "Your own question",
        description: "Set the title, and a description under it.",
        props: {
          title: "How was checkout?",
          description: "Tell us how it went.",
        },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...propsForTitle("Rate your experience"),
      {
        prop: "glyphs",
        type: "FaceGlyphs",
        defaultValue: "-",
        description:
          "Five custom glyphs, worst to best (values 1–5), replacing the built-in faces 😖 😕 😐 😊 😍. Pass emoji, icons, images, or { glyph, label } to name each one.",
      },
    ],
  },
  "like-dislike": {
    slug: "like-dislike",
    name: "Like / Dislike",
    description:
      "A thumbs up/down feedback component for React and shadcn/ui. Thumbs down asks what went wrong.",
    registryName: "like-dislike",
    tabLabel: "Thumbs",
    icon: "thumbs",
    preview: "thumbs",
    componentName: "LikeDislike",
    examples: [
      {
        id: "stacked",
        title: "Stacked",
        description: "A card with Yes and No, for the end of a task.",
        props: { layout: "stacked", title: "Did setup go smoothly?" },
      },
      {
        id: "always",
        title: "A note after every answer",
        description: "Yes opens the note box too.",
        props: { followUp: "always" },
      },
      {
        id: "never",
        title: "Send every answer at once",
        description: "No note box. Yes and No both send straight away.",
        props: { followUp: "never" },
      },
      {
        id: "glyphs",
        title: "Your own glyphs",
        description: "Pass two glyphs: like, then dislike.",
        props: { glyphs: ["👍", "👎"] },
      },
      {
        id: "question",
        title: "Your own question",
        description: "Set the title to fit the page.",
        props: { title: "Did this answer your question?" },
      },
    ],
    example: {
      layout: "inline",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...propsForTitle("Was this helpful?"),
      {
        prop: "glyphs",
        type: "ThumbGlyphs",
        defaultValue: "-",
        description:
          "Two custom glyphs, replacing the built-in thumb icons: like (value 1), then dislike (value 0). Pass emoji, icons, images, or { glyph, label } to name each one.",
      },
    ],
  },
  "star-rating": {
    slug: "star-rating",
    name: "Star Rating",
    description:
      "A 1–5 star rating component for React and shadcn/ui. One or two stars ask what went wrong.",
    registryName: "star-rating",
    tabLabel: "Stars",
    icon: "star",
    preview: "star",
    componentName: "StarRating",
    examples: [
      {
        id: "inline",
        title: "Inline",
        description:
          "A one-line bar. One or two stars open a note; three to five send at once.",
        props: { layout: "inline", title: "Rate this page" },
      },
      {
        id: "inline-note",
        title: "Inline with a note every time",
        description: "Every rating opens the note box.",
        props: {
          layout: "inline",
          followUp: "always",
          title: "Rate this page",
        },
      },
      {
        id: "always",
        title: "Ask for a note after every rating",
        description: "Five stars open the note box too.",
        props: { followUp: "always" },
      },
      {
        id: "hearts",
        title: "Hearts instead of stars",
        description:
          "Pass one glyph and its name. Controls read “Rate 3 hearts”.",
        props: { glyph: { glyph: "❤️", label: "heart" } },
      },
      {
        id: "question",
        title: "Your own question",
        description: "Set the title to fit the moment.",
        props: { title: "Rate your onboarding" },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...propsForTitle("Rate your experience"),
      {
        prop: "glyph",
        type: "FeedbackGlyph",
        defaultValue: "-",
        description:
          'One custom glyph repeated five times, replacing the built-in star, such as a heart. Pass { glyph, label: "heart" } so controls read “Rate 3 hearts”.',
      },
    ],
  },
  nps: {
    slug: "nps",
    name: "NPS",
    description:
      "An NPS survey component (0–10) for React and shadcn/ui. People answer in words first, then pick a score from that range. Scores of 0–6 ask what would make it better.",
    registryName: "nps",
    tabLabel: "NPS",
    icon: "nps",
    preview: "nps",
    componentName: "NpsScore",
    examples: [
      {
        id: "always",
        title: "A note after every score",
        description: "Promoters get the note box too.",
        props: { followUp: "always" },
      },
      {
        id: "never",
        title: "Send every score at once",
        description: "No note box. Each score sends straight away.",
        props: { followUp: "never" },
      },
      {
        id: "question",
        title: "Your own question",
        description: "Name your product in the question.",
        props: { title: "How likely are you to recommend Acme to a teammate?" },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: propsForTitle("How likely are you to recommend us?"),
  },
  "feedback-form": {
    slug: "feedback-form",
    name: "Feedback Form",
    description:
      "A feedback form for React and shadcn/ui. One text box, with the page, browser and screen size attached.",
    registryName: "feedback-form",
    tabLabel: "Form",
    icon: "emoji",
    preview: "form",
    componentName: "FeedbackForm",
    examples: [
      {
        id: "bug",
        title: "A bug report",
        description: "Change the title and the hint in the text box.",
        props: {
          title: "Report a bug",
          placeholder: "What did you expect to happen?",
        },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...formProps("FormPayload"),
      {
        prop: "title",
        type: "string",
        defaultValue: '"What happened?"',
        description: "Heading above the text field.",
      },
      {
        prop: "placeholder",
        type: "string",
        defaultValue: '"Tell us what went wrong or what you expected…"',
        description: "Hint inside the named text field.",
      },
      {
        prop: "thankYouMessage",
        type: "ReactNode",
        defaultValue: '"Got it. Sorry about that."',
        description:
          "Persistent confirmation, followed by We read every message.",
      },
      {
        prop: "submit",
        type: "WidgetSubmit<FormPayload>",
        defaultValue: "-",
        description:
          "Async handler receiving widgetType: form, location, trimmed text, and context. Without it, completion is local.",
      },
      {
        prop: "onDone",
        type: "() => void",
        defaultValue: "-",
        description:
          "Fires once about 2 seconds after confirmation appears. Hosts can close their container; unmounting cancels the callback.",
      },
    ],
  },
  survey: {
    slug: "survey",
    name: "Survey",
    description:
      "A one-question survey for React and shadcn/ui. Users pick a reason, then add an optional note.",
    registryName: "survey",
    tabLabel: "Survey",
    icon: "emoji",
    preview: "survey",
    componentName: "Survey",
    examples: [
      {
        id: "reasons",
        title: "Your own reasons",
        description:
          "Pass the reasons that fit your question. Each one opens an optional note.",
        props: {
          title: "Why are you downgrading?",
          options: [
            { label: "Too expensive", value: "price" },
            { label: "I only needed it once", value: "one-off" },
            { label: "Missing an integration", value: "integration" },
            { label: "Other", value: "other" },
          ],
        },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...formProps("SurveyPayload"),
      {
        prop: "title",
        type: "string",
        defaultValue: '"Why are you leaving?"',
        description: "Question naming the reason group.",
      },
      {
        prop: "description",
        type: "string",
        defaultValue: '"One click helps us improve."',
        description: "Supporting text below the question.",
      },
      {
        prop: "options",
        type: "readonly SurveyOption[]",
        defaultValue: "Five cancellation reasons",
        description: surveyOptionsDescription,
      },
      {
        prop: "thankYouMessage",
        type: "ReactNode",
        defaultValue: '"Thanks for telling us."',
        description: "Persistent confirmation after Send succeeds.",
      },
      {
        prop: "submit",
        type: "WidgetSubmit<SurveyPayload>",
        defaultValue: "-",
        description:
          "Async handler receiving widgetType: survey, location, the chosen string value, and optional trimmed text. Without it, completion is local.",
      },
      {
        prop: "onSkip",
        type: "() => void",
        defaultValue: "-",
        description:
          "Called by Skip before or after a pick. Does not submit, reset, or show confirmation. The host owns dismissal.",
      },
      {
        prop: "onDone",
        type: "() => void",
        defaultValue: "-",
        description:
          "Fires once about 2 seconds after confirmation appears. Unmounting cancels the callback.",
      },
    ],
  },
  "response-feedback": {
    slug: "response-feedback",
    name: "Response Feedback",
    description:
      "Thumbs up/down for AI and chat answers, for React and shadcn/ui. Good sends at once; Bad asks for a reason.",
    registryName: "response-feedback",
    tabLabel: "Response",
    icon: "thumbs",
    preview: "response",
    componentName: "ResponseFeedback",
    examples: [
      {
        id: "reasons",
        title: "Your own reasons",
        description:
          "Pass the reasons that fit your answers. Bad shows them as toggles above the note.",
        props: {
          reasons: ["Wrong answer", "Out of date", "Missing a source", "Other"],
        },
      },
      {
        id: "response-id",
        title: "Tie the vote to an answer",
        description:
          "Pass your id for the answer. It is sent with the vote, so you can find the answer later.",
        props: { responseId: "msg_42" },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...sharedRows(
        ["location", "disabled", "className", "style", ...submissionRows],
        "ResponsePayload",
      ),
      {
        prop: "responseId",
        type: "string",
        defaultValue: "-",
        description:
          "Your id for the answer, sent with the vote as responseId.",
      },
      {
        prop: "reasons",
        type: "readonly string[]",
        defaultValue: "Five reasons",
        description:
          "Toggles offered after Bad; one can be picked. Defaults are Not accurate, Didn't follow instructions, Too long, Unsafe, and Other.",
      },
      {
        prop: "submit",
        type: "WidgetSubmit<ResponsePayload>",
        defaultValue: "-",
        description:
          "Async handler receiving widgetType: response, location, value (1 for Good, 0 for Bad), and responseId, reason, and trimmed text when present. Without it, completion is local.",
      },
    ],
    guide: responseGuide,
  },
  "toast-feedback": {
    slug: "toast-feedback",
    name: "Toast Feedback",
    description:
      "A once-per-session toast for React and shadcn/ui. After a failure it asks “Something not working?” and opens the Feedback Form with the error attached.",
    registryName: "toast-feedback",
    tabLabel: "Toast",
    icon: "emoji",
    preview: "toast",
    componentName: "ToastFeedback",
    examples: [
      {
        id: "fetch",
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
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...sharedRows(
        [
          "location",
          "disabled",
          "className",
          "style",
          "submitLabel",
          ...submissionRows,
        ],
        "FormPayload",
        {
          className: "Additional class names applied to the toast container.",
        },
      ),
      {
        prop: "detectDeadClicks",
        type: "boolean",
        defaultValue: "true",
        description:
          "Offers the toast after three clicks within one second on the same spot that does nothing. Clicks on links, buttons, fields, and the toast don't count.",
      },
      {
        prop: "message",
        type: "string",
        defaultValue: '"Something not working?"',
        description: "Question shown in the toast.",
      },
      {
        prop: "actionLabel",
        type: "string",
        defaultValue: '"Tell us"',
        description: "Button in the toast that opens the Feedback Form.",
      },
      {
        prop: "title",
        type: "string",
        defaultValue: '"What happened?"',
        description: "Heading above the form's text field.",
      },
      {
        prop: "placeholder",
        type: "string",
        defaultValue: '"Tell us what went wrong or what you expected…"',
        description: "Hint inside the named text field.",
      },
      {
        prop: "thankYouMessage",
        type: "ReactNode",
        defaultValue: '"Got it. Sorry about that."',
        description:
          "Confirmation, followed by We read every message. The form closes about 2 seconds later.",
      },
      {
        prop: "submit",
        type: "WidgetSubmit<FormPayload>",
        defaultValue: "-",
        description:
          "Async handler receiving widgetType: form, location, trimmed text, context, and the reported error's name and message. Without it, completion is local.",
      },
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
        title: "Your own labels",
        description: "Rename the two toolbar actions.",
        props: { editLabel: "Suggest a fix", reportLabel: "Flag" },
      },
      {
        id: "article",
        title: "Inside an article",
        description:
          "Wrap a whole article. A selection can cross the heading and paragraphs, as long as it stays inside.",
        props: { scene: "article" },
      },
    ],
    example: {
      layout: "stacked",
      size: "default",
      followUp: "negative",
    },
    props: [
      ...sharedRows(
        ["location", "disabled", "className", "style", ...submissionRows],
        "SelectionPayload",
        {
          disabled: "Hides the toolbar and ignores new selections.",
          className: "Additional class names applied to the wrapping element.",
          style:
            "Inline styles and typed --feedback-* token overrides for the toolbar and panel. No global theme changes.",
        },
      ),
      {
        prop: "children",
        type: "ReactNode",
        defaultValue: "-",
        description:
          "Content people can select from. A selection must start and end inside it.",
      },
      {
        prop: "editLabel",
        type: "string",
        defaultValue: '"Suggest edit"',
        description:
          "Toolbar action that opens a suggested change. It also names the panel.",
      },
      {
        prop: "reportLabel",
        type: "string",
        defaultValue: '"Report"',
        description:
          "Toolbar action that opens a report. It also names the panel.",
      },
      {
        prop: "thankYouMessage",
        type: "ReactNode",
        defaultValue: '"Thanks. We\'ll take a look."',
        description:
          "Confirmation shown before the panel closes about 2 seconds later.",
      },
      {
        prop: "submit",
        type: "WidgetSubmit<SelectionPayload>",
        defaultValue: "-",
        description:
          "Async handler receiving widgetType: selection, location, kind (edit or report), the quote, and optional trimmed text. Without it, completion is local.",
      },
    ],
    guide: selectionGuide,
  },
};

export const widgetDocs: WidgetDocConfig[] = Object.values(
  widgetDefinitions,
).map((widget) => ({
  ...widget,
  installSnippet: getInstallCommands(widget.registryName).bun,
  usageSnippet: getUsageSnippet(widget),
  installMetadata: getInstallMetadata(widget),
}));

export function getWidgetDoc(slug: string) {
  return widgetDocs.find((widget) => widget.slug === slug);
}
