import { expect, test } from "bun:test";
import registry from "registry/registry.json";
import { blockDocs, getBlockDoc } from "./block-catalog";
import { getBlockMarkdown } from "./block-markdown";
import { COMPONENTS_REQUIREMENT, REQUIREMENTS_LINE } from "./requirements";
import { getWidgetDoc, widgetDocs } from "./widget-catalog";
import { getAgentIndex, getWidgetMarkdown } from "./widget-markdown";

const live = { INSTALL_COMMANDS: "live" };

test("every Markdown export states Tailwind v4, React 19 and the upgrade paths", () => {
  const exports = [
    getAgentIndex({}),
    ...widgetDocs.map((widget) => getWidgetMarkdown(widget, {})),
    ...blockDocs.map((block) => getBlockMarkdown(block, {})),
  ];
  for (const markdown of exports) {
    expect(markdown).toContain(REQUIREMENTS_LINE);
    expect(markdown).toContain("npx @tailwindcss/upgrade");
    expect(markdown).toContain("https://ui.shadcn.com/docs/tailwind-v4");
  }
  for (const widget of widgetDocs) {
    const markdown = getWidgetMarkdown(widget, {});
    expect(markdown).toContain("shadcn add button dialog --overwrite");
    expect(markdown).toContain("tsconfig.app.json");
  }
});

test("every registry item's post-install note repeats the requirement", () => {
  for (const item of registry.items) {
    if (item.name === "feedback-system") continue;
    const docs = (item as { docs?: string }).docs ?? "";
    expect(docs).toContain("Tailwind CSS v4 and React 19");
    expect(docs).toContain("npx @tailwindcss/upgrade");
  }
});

test("llms.txt namespace commands use registry item names, never widget names", () => {
  const index = getAgentIndex(live);
  const items = registry.items.map((item) => item.name);
  expect(index).toContain("add @sentimeter/feedback");
  for (const dead of ["emoji-feedback", "like-dislike", "star-rating", "nps"]) {
    expect(items).not.toContain(dead);
    expect(index).not.toContain(`@sentimeter/${dead}`);
  }
});

test("the Error page note says it is Next.js only", () => {
  const item = registry.items.find((entry) => entry.name === "error-feedback");
  expect((item as { docs?: string }).docs).toContain("Next.js App Router only");
});

test("payload docs match the real values and shape", () => {
  const thumbs = getWidgetMarkdown(getWidgetDoc("like-dislike")!, {});
  expect(thumbs).toContain("Yes sends value 1 and No sends value 2");
  expect(thumbs).not.toContain("0 or 1");
  for (const slug of ["emoji-feedback", "star-rating", "nps"] as const) {
    expect(getWidgetMarkdown(getWidgetDoc(slug)!, {})).toContain("choices");
  }
  expect(getWidgetMarkdown(getWidgetDoc("survey")!, {})).toContain(
    "value and label carry only the first pick",
  );
  expect(getWidgetMarkdown(getWidgetDoc("nps")!, {})).toContain("/api/nps");
  expect(getWidgetMarkdown(getWidgetDoc("feedback-form")!, {})).toContain(
    '"idea" or "other" (both neutral)',
  );
});

test("the feedback item's post-install note matches the payload and UI", () => {
  const docs = (
    registry.items.find((item) => item.name === "feedback") as {
      docs: string;
    }
  ).docs;
  expect(docs).toContain("{ value, label, tone, note, choices }");
  expect(docs).toContain("Content-Type");
  expect(docs).toContain("Retry");
  expect(docs).not.toContain("Try again");
});

test("registry notes and Getting Started share one Error page warning", () => {
  expect(getWidgetMarkdown(widgetDocs[0]!, {})).toContain(
    "Error page is for Next.js App Router only",
  );
});

test("llms.txt names the Button and Dialog requirement", () => {
  expect(getAgentIndex({})).toContain(COMPONENTS_REQUIREMENT);
});

test("the feedback item's post-install note links a page that covers all four components", () => {
  const docs = (
    registry.items.find((item) => item.name === "feedback") as {
      docs: string;
    }
  ).docs;
  expect(docs).toContain("/components/getting-started");
  expect(docs).not.toContain("/components/emoji-feedback");
});

test("the Error page usage line puts only the identifier in code", () => {
  const markdown = getBlockMarkdown(getBlockDoc("error-feedback")!, {});
  expect(markdown).toContain("Import `ErrorPage` (the default export) from `");
});
