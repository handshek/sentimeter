import { expect, test } from "bun:test";
import registry from "registry/registry.json";
import { blockDocs } from "./block-catalog";
import { getBlockMarkdown } from "./block-markdown";
import { REQUIREMENTS_LINE } from "./requirements";
import { widgetDocs } from "./widget-catalog";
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
