import type { Root } from "fumadocs-core/page-tree";
import { blockDocs } from "./block-catalog";
import { widgetDocs } from "./widget-catalog";

// Components are the primitive with one picker each, plus Survey. Patterns are
// ready-made uses of them with copy and placement decided; their pages keep
// their /components addresses.
export const PATTERN_WIDGETS = new Set<string>([
  "feedback-form",
  "response-feedback",
  "toast-feedback",
  "selection-feedback",
]);

// The "Get started" group. A later guide (skills, AI agents, design system) is
// one more entry here.
export const guidePages = [
  { name: "Introduction", url: "/components/introduction" },
  { name: "Installation", url: "/components/getting-started" },
  { name: "All components", url: "/components" },
];

const widgetPage = (widget: (typeof widgetDocs)[number]) => ({
  type: "page" as const,
  name: widget.name,
  url: `/components/${widget.slug}`,
});

export const docsTree: Root = {
  name: "Docs",
  children: [
    { type: "separator", name: "Get started" },
    ...guidePages.map((guide) => ({ type: "page" as const, ...guide })),
    { type: "separator", name: "Components" },
    ...widgetDocs
      .filter((widget) => !PATTERN_WIDGETS.has(widget.slug))
      .map(widgetPage),
    { type: "separator", name: "Patterns" },
    ...widgetDocs
      .filter((widget) => PATTERN_WIDGETS.has(widget.slug))
      .map(widgetPage),
    ...blockDocs.map((block) => ({
      type: "page" as const,
      name: block.name,
      url: `/components/patterns/${block.slug}`,
    })),
  ],
};

export const widgetToc = [
  { title: "Preview", url: "#preview", depth: 2 },
  { title: "Installation", url: "#installation", depth: 2 },
  { title: "Usage", url: "#usage", depth: 2 },
  { title: "Props", url: "#props", depth: 2 },
];

/** A component page lists its examples between Preview and Installation. */
export function componentToc(
  examples: readonly { id: string; title: string }[],
  referenceTitle: "Props" | "Parts" = "Props",
) {
  const toc = widgetToc.map((entry) =>
    entry.url === "#props" ? { ...entry, title: referenceTitle } : entry,
  );
  if (!examples.length) return toc;
  const [preview, ...rest] = toc;
  return [
    preview!,
    { title: "Examples", url: "#examples", depth: 2 },
    ...examples.map((example) => ({
      title: example.title,
      url: `#example-${example.id}`,
      depth: 3,
    })),
    ...rest,
  ];
}

export const gettingStartedSections = [
  {
    title: "Start with a shadcn app",
    url: "#prerequisites",
    depth: 2,
    content:
      "Requires Tailwind CSS v4 and React 19, plus TypeScript and shadcn. Needs a current shadcn Button and Dialog. Setup notes for custom aliases, Vite tsconfig, CLI exit codes and Error page.",
  },
  {
    title: "Install a component",
    url: "#install",
    depth: 2,
    content:
      "Install open source with bun, pnpm, npm or Yarn using shadcn add. Local demos send no requests and do not store feedback.",
  },
  {
    title: "Connect your backend",
    url: "#submission",
    depth: 2,
    content:
      "Pass an asynchronous onSubmit handler to validate and persist feedback. It receives value, label, tone, note and choices; thumbs send 1 and 2. Without a handler, submission completes locally and logs to the console. Failed submissions remain retryable.",
  },
  {
    title: "Keep it accessible",
    url: "#accessibility",
    depth: 2,
    content:
      "Keyboard focus, accessible reaction names, aria-pressed, success and error announcements. Minimum container width 288px. Reaction targets stay 44px tall; the NPS scale divides the card's width evenly into eleven 44px tall scores. Arrow keys move within a rating scale, a scale and a list of options. Survey asks one question at a time and moves focus to each new step.",
  },
  {
    title: "Using an AI agent",
    url: "#agents",
    depth: 2,
    content:
      "llms.txt, Markdown docs, namespaced registry @sentimeter, components.json and shadcn MCP integration.",
  },
];

export const designSystemSections = [
  {
    title: "System overview",
    url: "/design-system",
    content:
      "Sentimeter’s shared visual language for the website, documentation, dashboard, and feedback components. Foundations, reusable components, and page composition.",
  },
  {
    title: "Typography",
    url: "/design-system/typography",
    content:
      "Geist Sans and Geist Mono, responsive type scale, display and page headings, section titles, body copy, labels, captions, code, and readable line lengths.",
  },
  {
    title: "Color",
    url: "/design-system/color",
    content:
      "Semantic colors and foreground pairs. Background, card, muted, primary action, accent, border, focus, destructive, and status colors in light and dark themes.",
  },
  {
    title: "Layout and space",
    url: "/design-system/layout",
    content:
      "Spacing scale, responsive containers, content grids, section rhythm, radius, surfaces, and elevation. The parent owns composition; components own internal spacing.",
  },
  {
    title: "Icons and motion",
    url: "/design-system/icons-motion",
    content:
      "Lucide icons, accessible labels, glyph size and stroke, touch targets, transitions, and reduced motion. Emoji faces are the one built-in exception.",
  },
  {
    title: "Components",
    url: "/design-system/components",
    content:
      "Installed shadcn components and interactive states: buttons, form controls, badges, cards, tabs, tables, feedback, focus, disabled, error, and success.",
  },
  {
    title: "Page patterns",
    url: "/design-system/patterns",
    content:
      "Composing foundations and components into landing pages, documentation, dashboards, forms, empty states, and error recovery.",
  },
  {
    title: "Feedback components",
    url: "/design-system/widgets",
    content:
      "The component inherits the host theme. Stacked and inline layouts, custom glyphs, tokens, Lucide icons, native emoji, and submission states.",
  },
];
