import { createSearchAPI } from "fumadocs-core/search/server";
import { blockDocs } from "@/lib/block-catalog";
import { getBlockMarkdown } from "@/lib/block-markdown";
import { widgetDocs } from "@/lib/widget-catalog";
import { getWidgetMarkdown } from "@/lib/widget-markdown";
import { introductionSections } from "@/lib/introduction";
import {
  designSystemSections,
  gettingStartedSections,
} from "@/lib/docs-navigation";

// This public route intentionally sits outside the hosted /api auth boundary.
export const { GET } = createSearchAPI("simple", {
  indexes: [
    {
      title: "Components",
      url: "/components",
      content:
        "Open-source feedback components and patterns for React and shadcn/ui: a feedback form, ratings, NPS, a cancellation survey, thumbs on AI answers, an error toast and text-selection feedback. MIT licensed source you own.",
    },
    ...introductionSections.map((section) => ({
      title: section.title,
      url: `/components/introduction${section.url}`,
      breadcrumbs: ["Docs"],
      content: section.content,
    })),
    ...gettingStartedSections.map((section) => ({
      title: section.title,
      url: `/components/getting-started${section.url}`,
      breadcrumbs: ["Docs"],
      content: section.content,
    })),
    ...designSystemSections.map((section) => ({
      title: section.title,
      url: section.url,
      breadcrumbs: ["Design system"],
      content: section.content,
    })),
    ...widgetDocs.map((widget) => ({
      title: widget.name,
      description: widget.description,
      url: `/components/${widget.slug}`,
      content: getWidgetMarkdown(widget),
    })),
    ...blockDocs.map((block) => ({
      title: block.name,
      description: block.description,
      url: `/components/patterns/${block.slug}`,
      breadcrumbs: ["Patterns"],
      content: getBlockMarkdown(block),
    })),
  ],
});
