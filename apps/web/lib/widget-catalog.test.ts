import { expect, test } from "bun:test";
import {
  getInstallCommands,
  getUsageSnippet,
  getWidgetDoc,
  isRatingWidget,
  widgetDocs,
} from "./widget-catalog";
import { getAgentIndex, getWidgetMarkdown } from "./widget-markdown";
import { docsTree } from "./docs-navigation";
import { REGISTRY_URL } from "registry/site.config";

test("every launch widget has a complete, compatible registry install", () => {
  expect(widgetDocs.map((widget) => widget.slug)).toEqual([
    "emoji-feedback",
    "like-dislike",
    "star-rating",
    "nps",
    "feedback-form",
    "survey",
    "response-feedback",
    "toast-feedback",
    "selection-feedback",
  ]);

  const emoji = getWidgetDoc("emoji-feedback")!.installMetadata;
  expect(emoji.targetFiles).toEqual(["components/ui/feedback.tsx"]);
  expect(emoji.sharedFolder).toBe("");
  expect(emoji.shadcnDependencies).toEqual(["button", "textarea", "drawer"]);
  expect(emoji.packageDependencies).toEqual([]);

  for (const widget of widgetDocs.filter((doc) => !doc.primitive)) {
    const metadata = widget.installMetadata;
    expect(metadata.targetFiles).toContain(metadata.widgetFiles[0]!);
    expect(metadata.targetFiles).toContain(
      "components/sentimeter/feedback-system/core/errors.ts",
    );
    expect(metadata.targetFiles).toContain(
      "components/sentimeter/feedback-system/design-system.ts",
    );
    expect(metadata.sharedFolder).toBe(
      "components/sentimeter/feedback-system/",
    );
    expect(metadata.shadcnDependencies).toEqual([
      "button",
      "textarea",
      "label",
    ]);
    expect(metadata.packageDependencies).toEqual(["lucide-react"]);
    expect(getInstallCommands(widget.registryName).bun).toBe(
      `bunx shadcn@latest add "${REGISTRY_URL}/r/${widget.slug}.json"`,
    );
  }
  expect(getWidgetDoc("not-a-widget")).toBeUndefined();
});

test("install metadata names each widget's own file, plus the Feedback Form that Toast Feedback opens", () => {
  expect(
    Object.fromEntries(
      widgetDocs.map((widget) => [
        widget.slug,
        widget.installMetadata.widgetFiles,
      ]),
    ),
  ).toEqual({
    "emoji-feedback": ["components/ui/feedback.tsx"],
    "like-dislike": ["components/ui/feedback.tsx"],
    "star-rating": ["components/ui/feedback.tsx"],
    nps: ["components/sentimeter/nps-score.tsx"],
    "feedback-form": ["components/sentimeter/feedback-form.tsx"],
    survey: ["components/sentimeter/survey.tsx"],
    "response-feedback": ["components/sentimeter/response-feedback.tsx"],
    "toast-feedback": [
      "components/sentimeter/toast-feedback.tsx",
      "components/sentimeter/feedback-form.tsx",
    ],
    "selection-feedback": ["components/sentimeter/selection-feedback.tsx"],
  });
});

test("generated examples keep submission options and stay free of hosted details", () => {
  expect(
    Object.fromEntries(
      widgetDocs.map((widget) => [
        widget.slug,
        getUsageSnippet(widget).includes('layout="inline"'),
      ]),
    ),
  ).toEqual({
    "emoji-feedback": false,
    "like-dislike": false,
    "star-rating": false,
    nps: false,
    "feedback-form": false,
    survey: false,
    "response-feedback": false,
    "toast-feedback": false,
    "selection-feedback": false,
  });
  expect(getWidgetMarkdown(getWidgetDoc("like-dislike")!)).toContain(
    "<FeedbackThumbs />",
  );
  expect(getWidgetMarkdown(getWidgetDoc("star-rating")!)).toContain(
    "<FeedbackStars />",
  );
  for (const widget of widgetDocs) {
    const example = getUsageSnippet(
      widget,
      { layout: "inline", followUp: "always", size: "lg" },
      "custom",
    );
    if (!isRatingWidget(widget)) {
      expect(example).not.toContain("layout=");
      expect(example).not.toContain("followUp=");
      expect(example).not.toContain("size=");
    } else {
      expect(example).toContain('layout="inline"');
      expect(example).toContain('followUp="always"');
      expect(example).toContain('size="lg"');
    }
    expect(example).not.toContain("autoHide");
    expect(example).toContain("submit={saveFeedback}");
    const markdown = getWidgetMarkdown(widget);
    expect(markdown).not.toContain("apiKey");
    expect(markdown).not.toContain("/dashboard");
    expect(markdown).not.toContain("Hosted Analytics");
    expect(widget.props.map((row) => row.prop)).not.toContain("endpoint");
  }
});

test("NPS docs connect the public item to its source and launch behavior", () => {
  const nps = getWidgetDoc("nps")!;
  expect(nps.componentName).toBe("NpsScore");
  expect(nps.example.followUp).toBe("negative");
  const example = getUsageSnippet(nps);
  expect(example).toContain("@/components/sentimeter/nps-score");
  expect(getWidgetMarkdown(nps)).toContain("NPS 0–6");
  expect(getAgentIndex()).toContain("/components/nps/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "NPS",
    url: "/components/nps",
  });
});

test("FeedbackForm docs describe its payload, context, and container callback", () => {
  const form = getWidgetDoc("feedback-form")!;
  expect(form.componentName).toBe("FeedbackForm");
  expect(getUsageSnippet(form)).toContain(
    "@/components/sentimeter/feedback-form",
  );
  expect(form.props.map((row) => row.prop)).toContain("onDone");
  expect(form.props.map((row) => row.prop)).not.toContain("followUp");
  const markdown = getWidgetMarkdown(form);
  expect(markdown).toContain('widgetType: "form"');
  expect(markdown).toContain("window.innerWidth/innerHeight in CSS pixels");
  expect(markdown).toContain("without its query string or hash");
  expect(markdown).toContain("Unmounting cancels the pending callback");
  expect(markdown).not.toContain('layout="inline"');
  expect(markdown).not.toContain("Negative means");
  expect(getAgentIndex()).toContain("/components/feedback-form/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Feedback Form",
    url: "/components/feedback-form",
  });
});

test("Survey docs describe reason values, optional notes, and host-owned Skip", () => {
  const survey = getWidgetDoc("survey")!;
  expect(survey.componentName).toBe("Survey");
  expect(getUsageSnippet(survey)).toContain("@/components/sentimeter/survey");
  expect(survey.props.map((row) => row.prop)).toContain("options");
  expect(survey.props.map((row) => row.prop)).toContain("onSkip");
  expect(survey.props.map((row) => row.prop)).not.toContain("followUp");
  const markdown = getWidgetMarkdown(survey);
  expect(markdown).toContain('widgetType: "survey"');
  expect(markdown).toContain("value: string");
  expect(markdown).toContain(
    "Skip calls onSkip without submitting, resetting, or showing a thank-you",
  );
  expect(markdown).toContain("notePlaceholder");
  expect(markdown).toContain("too-expensive");
  expect(markdown).toContain("Survey collects no page or device context");
  expect(markdown).not.toContain('layout="inline"');
  expect(markdown).not.toContain("Negative means");
  expect(getAgentIndex()).toContain("/components/survey/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Survey",
    url: "/components/survey",
  });
});

test("Response Feedback docs print reasons and responseId and describe its payload", () => {
  const response = getWidgetDoc("response-feedback")!;
  expect(getUsageSnippet(response)).toContain(
    "@/components/sentimeter/response-feedback",
  );
  const [reasons, responseId] = response.examples;
  expect(getUsageSnippet(response, reasons!.props)).toContain(
    '        "Missing a source",',
  );
  expect(getUsageSnippet(response, responseId!.props)).toContain(
    'responseId="msg_42"',
  );
  const markdown = getWidgetMarkdown(response);
  expect(markdown).toContain('widgetType: "response"');
  expect(markdown).toContain("Didn't follow instructions");
  expect(markdown).not.toContain("Negative means");
  expect(markdown).not.toContain("The thank-you stays on screen");
  expect(getAgentIndex()).toContain("/components/response-feedback/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Response Feedback",
    url: "/components/response-feedback",
  });
});

test("Toast Feedback docs show reportProblem, the failed fetch, and the session limit", () => {
  const toast = getWidgetDoc("toast-feedback")!;
  const usage = getUsageSnippet(toast);
  expect(usage).toContain(
    'import { ToastFeedback, reportProblem } from "@/components/sentimeter/toast-feedback";',
  );
  expect(usage).toContain('reportProblem(new Error("Request failed"))');
  const fetchExample = toast.examples.find((e) => e.id === "fetch")!;
  const fetchCode = getUsageSnippet(toast, fetchExample.props);
  expect(fetchCode).toContain("} catch (error) {\n    reportProblem(error);");
  expect(fetchCode).toContain("onClick={saveSettings}");
  const quiet = toast.examples.find((e) => e.id === "no-dead-clicks")!;
  expect(getUsageSnippet(toast, quiet.props)).toContain(
    "detectDeadClicks={false}",
  );
  const markdown = getWidgetMarkdown(toast);
  expect(markdown).toContain("sentimeter:toast-feedback-shown");
  expect(markdown).toContain("error?: { name: string, message: string }");
  expect(markdown).toContain("`components/sentimeter/feedback-form.tsx`");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Toast Feedback",
    url: "/components/toast-feedback",
  });
});

test("Selection Feedback docs wrap content and describe the quoted payload", () => {
  const selection = getWidgetDoc("selection-feedback")!;
  expect(getUsageSnippet(selection)).toContain(
    "<SelectionFeedback>\n      <p>\n",
  );
  const [labels, article] = selection.examples;
  expect(getUsageSnippet(selection, labels!.props)).toContain(
    '      editLabel="Suggest a fix"\n      reportLabel="Flag"\n    >',
  );
  expect(getUsageSnippet(selection, article!.props)).toContain(
    "<h2>Connect your backend</h2>",
  );
  const markdown = getWidgetMarkdown(selection);
  expect(markdown).toContain('widgetType: "selection"');
  expect(markdown).toContain('kind: "edit" | "report"');
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Selection Feedback",
    url: "/components/selection-feedback",
  });
});

test("every emoji snippet defines the handlers it uses, so a copy runs", () => {
  const primitive = getWidgetDoc("emoji-feedback")!.primitive!;
  const snippets = [
    primitive.previewCode.card,
    primitive.previewCode.inline,
    primitive.backendCode.card,
    primitive.backendCode.inline,
    ...primitive.examples.map((example) => example.code),
  ];
  for (const code of snippets) {
    for (const [, handler] of code.matchAll(/(?:onSubmit|action)=\{(\w+)\}/g)) {
      expect(code).toContain(`function ${handler}(`);
    }
  }
  expect(primitive.previewCode.card).not.toContain("onSubmit");
});
