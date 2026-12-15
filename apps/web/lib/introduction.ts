// Introduction prose shared by the page and its Markdown copy.
import { REPOSITORY_URL, SITE_URL } from "./widget-catalog";

export const INTRODUCTION_LEAD =
  "Open-source feedback components for shadcn/ui and React. You install the source and own it, and feedback saves to your own backend.";

export const INTRODUCTION_ABOUT =
  "You add a component with the shadcn CLI, so it lands in your app as readable source files, not a hosted embed. It follows your app’s theme. Pass a submit handler to save feedback to your own backend; without one, nothing is sent or stored. No Sentimeter account is required.";

export const INTRODUCTION_COMPONENTS =
  "A component is one feedback control: a picker such as emoji faces, thumbs, stars or an NPS scale, or a Survey that asks a few questions in one card.";

export const INTRODUCTION_PATTERNS =
  "A pattern is a ready-made use of a component for one spot in your app, such as a feedback form, thumbs under an AI answer or a toast after an error. It installs as an editable host file with the copy and placement decided, and pulls in its component.";

export const introductionSections = [
  {
    title: "What Sentimeter is",
    url: "#about",
    depth: 2,
    content: `${INTRODUCTION_LEAD} ${INTRODUCTION_ABOUT}`,
  },
  {
    title: "Components and patterns",
    url: "#components-and-patterns",
    depth: 2,
    content: `${INTRODUCTION_COMPONENTS} ${INTRODUCTION_PATTERNS}`,
  },
  {
    title: "Where to go next",
    url: "#next",
    depth: 2,
    content:
      "Installation covers requirements, installing a component and connecting your backend. Components lists every component and pattern.",
  },
];

export function getIntroductionMarkdown() {
  return `# Introduction

${INTRODUCTION_LEAD}

Documentation: ${SITE_URL}/components/introduction
Source: ${REPOSITORY_URL} (MIT)

## What Sentimeter is

${INTRODUCTION_ABOUT}

## Components and patterns

${INTRODUCTION_COMPONENTS}

${INTRODUCTION_PATTERNS}

## Where to go next

- [Installation](${SITE_URL}/components/getting-started/markdown): Requirements, installing a component and connecting your backend.
- [Components](${SITE_URL}/components): Every component and pattern.
`;
}
