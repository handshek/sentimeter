import { expect, test } from "bun:test";
import {
  getInstallCommands,
  getUsageSnippet,
  getWidgetDoc,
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
  expect(emoji.shadcnDependencies).toEqual(["button", "textarea"]);
  expect(emoji.packageDependencies).toEqual([]);

  for (const widget of widgetDocs) {
    const metadata = widget.installMetadata;
    expect(metadata.targetFiles).toContain("components/ui/feedback.tsx");
    expect(
      metadata.targetFiles.some((path) => path.includes("feedback-system")),
    ).toBe(false);
    expect(metadata.shadcnDependencies).toEqual(
      widget.slug === "feedback-form" || widget.slug === "toast-feedback"
        ? ["button", "input", "label", "textarea"]
        : ["button", "textarea"],
    );
    expect(getInstallCommands(widget.registryName).bun).toBe(
      `bunx shadcn@latest add "${REGISTRY_URL}/r/${widget.registryName}.json"`,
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
    nps: ["components/ui/feedback.tsx"],
    "feedback-form": [
      "components/sentimeter/blocks/feedback-form.tsx",
      "components/ui/feedback.tsx",
    ],
    survey: ["components/ui/survey.tsx", "components/ui/feedback.tsx"],
    "response-feedback": [
      "components/sentimeter/blocks/response-feedback.tsx",
      "components/ui/feedback.tsx",
    ],
    "toast-feedback": [
      "components/sentimeter/blocks/toast-feedback.tsx",
      "components/sentimeter/blocks/feedback-form.tsx",
      "components/ui/feedback.tsx",
    ],
    "selection-feedback": [
      "components/sentimeter/blocks/selection-feedback.tsx",
      "components/ui/feedback.tsx",
    ],
  });
});

test("block examples save through onSubmit and stay free of hosted details", () => {
  expect(getWidgetMarkdown(getWidgetDoc("like-dislike")!)).toContain(
    "<FeedbackThumbs />",
  );
  expect(getWidgetMarkdown(getWidgetDoc("star-rating")!)).toContain(
    "<FeedbackStars />",
  );
  for (const widget of widgetDocs) {
    const markdown = getWidgetMarkdown(widget);
    expect(markdown).not.toContain("apiKey");
    expect(markdown).not.toContain("/dashboard");
    expect(markdown).not.toContain("Hosted Analytics");
    expect(markdown).not.toContain("feedback-system");
    if (widget.primitive) continue;
    const example = getUsageSnippet(widget, undefined, "custom");
    expect(example).toContain("onSubmit={saveFeedback}");
    expect(example).toContain("async function saveFeedback(feedback: ");
    expect(example).not.toContain("submit={");
    expect(widget.props.map((row) => row.prop)).toContain("onSubmit");
  }
});

test("NPS docs point at the feedback primitive with a score-led note", () => {
  const nps = getWidgetDoc("nps")!;
  expect(nps.registryName).toBe("feedback");
  expect(nps.componentName).toBe("Feedback");
  const preview = nps.primitive!.previewCode.card;
  expect(preview).toContain("<FeedbackScale />");
  expect(preview).toContain("What would make it a 10?");
  expect(preview).toContain("What do you love most?");
  expect(nps.primitive!.previewCode.inline).toBeUndefined();
  const markdown = getWidgetMarkdown(nps);
  expect(markdown).toContain("tone is negative for 0–6");
  expect(markdown).not.toContain("a face is picked");
  expect(getAgentIndex()).toContain("/components/nps/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "NPS",
    url: "/components/nps",
  });
});

test("Survey docs install survey.tsx beside the primitive and show every kind of step", () => {
  const survey = getWidgetDoc("survey")!;
  expect(survey.registryName).toBe("survey");
  expect(survey.componentName).toBe("Survey");
  const preview = survey.primitive!.previewCode.card;
  expect(preview).toContain('from "@/components/ui/survey"');
  for (const part of [
    "<FeedbackFaces />",
    "<FeedbackScale />",
    "<FeedbackOptions multiple>",
    "<SurveyStep optional>",
    "<SurveyFooter />",
    "<SurveyThanks />",
  ]) {
    expect(preview).toContain(part);
  }
  expect(survey.primitive!.examples.map((example) => example.id)).toEqual([
    "survey-reasons",
    "survey-reward",
    "survey-landing",
  ]);
  const markdown = getWidgetMarkdown(survey);
  expect(markdown).toContain(
    "Adds `components/ui/survey.tsx` and `components/ui/feedback.tsx`.",
  );
  expect(getAgentIndex()).toContain("/components/survey/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Survey",
    url: "/components/survey",
  });
});

test("Feedback Form docs describe the kinds and the primitive's payload", () => {
  const form = getWidgetDoc("feedback-form")!;
  expect(form.componentName).toBe("FeedbackForm");
  const custom = getUsageSnippet(form, undefined, "custom");
  expect(custom).toContain(
    'import { FeedbackForm, type FeedbackFormSubmission } from "@/components/sentimeter/blocks/feedback-form";',
  );
  expect(form.props.map((row) => row.prop)).toContain("defaultKind");
  expect(form.props.map((row) => row.prop)).toContain("onClose");
  const [, signedIn] = form.examples;
  expect(getUsageSnippet(form, signedIn!.props)).toContain(
    'user={{ name: "Priya Raman", email: "priya@northwind.dev" }}',
  );
  const markdown = getWidgetMarkdown(form);
  expect(markdown).toContain('value is "bug" (negative), "idea" or "other"');
  expect(getAgentIndex()).toContain("/components/feedback-form/markdown");
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Feedback Form",
    url: "/components/feedback-form",
  });
});

test("Response Feedback docs print reasons and responseId and describe its payload", () => {
  const response = getWidgetDoc("response-feedback")!;
  expect(getUsageSnippet(response)).toContain(
    "@/components/sentimeter/blocks/response-feedback",
  );
  const [reasons, responseId] = response.examples;
  expect(getUsageSnippet(response, reasons!.props)).toContain(
    '        "Missing a source",',
  );
  expect(getUsageSnippet(response, responseId!.props)).toContain(
    'responseId="msg_42"',
  );
  expect(getUsageSnippet(response, undefined, "custom")).toContain(
    "type ResponseFeedbackSubmission }",
  );
  const markdown = getWidgetMarkdown(response);
  expect(markdown).toContain(
    "{ helpful: boolean, reasons: string[], note: string, responseId?: string }",
  );
  expect(markdown).toContain("Didn’t follow instructions");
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
    'import { ToastFeedback, reportProblem } from "@/components/sentimeter/blocks/toast-feedback";',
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
  expect(markdown).toContain(
    "`components/sentimeter/blocks/toast-feedback.tsx`, `components/sentimeter/blocks/feedback-form.tsx` and `components/ui/feedback.tsx`",
  );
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
  expect(markdown).toContain('kind: "edit" | "report"');
  expect(docsTree.children).toContainEqual({
    type: "page",
    name: "Selection Feedback",
    url: "/components/selection-feedback",
  });
});

test("every primitive snippet defines the handlers it uses, so a copy runs", () => {
  for (const slug of ["emoji-feedback", "nps", "survey"]) {
    const primitive = getWidgetDoc(slug)!.primitive!;
    const snippets = [
      primitive.previewCode.card,
      primitive.previewCode.inline,
      primitive.backendCode.card,
      primitive.backendCode.inline,
      ...primitive.examples.map((example) => example.code),
    ].filter((code): code is string => code !== undefined);
    for (const code of snippets) {
      for (const [, handler] of code.matchAll(
        /(?:onSubmit|action)=\{(\w+)\}/g,
      )) {
        expect(code).toContain(`function ${handler}(`);
      }
    }
    expect(primitive.previewCode.card).not.toContain("onSubmit");
  }
});

test("the sidebar lists the primitive's pickers and Survey as Components, the rest as Patterns", () => {
  const sections: Record<string, string[]> = {};
  let current = "";
  for (const node of docsTree.children) {
    if (node.type === "separator") current = String(node.name);
    else if (node.type === "page")
      (sections[current] ??= []).push(String(node.name));
  }
  expect(sections.Components).toEqual([
    "Emoji Feedback",
    "Like / Dislike",
    "Star Rating",
    "NPS",
    "Survey",
  ]);
  expect(sections.Patterns?.slice(0, 4)).toEqual([
    "Feedback Form",
    "Response Feedback",
    "Toast Feedback",
    "Selection Feedback",
  ]);
  expect(sections.Blocks).toBeUndefined();
});
