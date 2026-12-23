import registry from "registry/registry.json";
import { blockDocs } from "./block-catalog";
import {
  getUsageSnippet,
  namespaceConfig,
  packageManagers,
  REPOSITORY_URL,
  SITE_URL,
  widgetDocs,
  type WidgetDocConfig,
} from "./widget-catalog";
import {
  COMPONENTS_REQUIREMENT,
  REQUIREMENTS_LINE,
  REQUIREMENTS_MARKDOWN,
  REQUIREMENTS_UPGRADE,
  SETUP_NOTES_MARKDOWN,
} from "./requirements";
import {
  INSTALL_COMING_SOON,
  installCommandsFor,
  installCommandsLive,
  namespacedCommandFor,
  type InstallEnvironment,
} from "./install-access";

const code = (language: string, source: string) =>
  `\`\`\`${language}\n${source}\n\`\`\``;
const cell = (value: string) => value.replace(/\|/g, "\\|").replace(/\n/g, " ");
const listFiles = (paths: string[]) => {
  const names = paths.map((path) => `\`${path}\``);
  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
    : names.join("");
};

function getPrimitiveMarkdown(
  widget: WidgetDocConfig,
  environment: InstallEnvironment,
) {
  const primitive = widget.primitive!;
  const metadata = widget.installMetadata;
  const commands = installCommandsFor(widget.registryName, environment);
  return `# ${widget.name}

${widget.description}

Documentation: ${SITE_URL}/components/${widget.slug}
Source: ${REPOSITORY_URL} (MIT)

## Prerequisites

${REQUIREMENTS_MARKDOWN}
No Sentimeter account or runtime package is required.

## Installation

${commands ? packageManagers.map((manager) => `### ${manager}\n\n${code("sh", commands[manager])}`).join("\n\n") : INSTALL_COMING_SOON}

Adds ${listFiles(metadata.targetFiles)}.
shadcn dependencies: ${metadata.shadcnDependencies.join(", ")}. No other packages.
The built-in icons follow the project's shadcn icon library (iconLibrary in components.json: lucide, tabler, hugeicons, phosphor or remixicon). For any other setup, pass emoji with <FeedbackFaces variant="emoji" /> or your own FeedbackChoice children.

## Usage

Compose the parts you want, in the order you want, and delete the rest.
${primitive.usage}

${code("tsx", primitive.previewCode.card)}
${primitive.previewCode.inline ? `\nInline bar, from the same parts:\n\n${code("tsx", primitive.previewCode.inline)}\n` : ""}
Without onSubmit, nothing is sent or stored: it finishes locally and logs to the console.

## Your backend

${code("tsx", primitive.backendCode.card)}

${primitive.payload} Implement the endpoint in your own app: validate untrusted input, enforce authentication and abuse protection, and store the feedback before returning.

## Behavior

${primitive.behavior.join("\n\n")}

## Examples

${primitive.examples.map((example) => `### ${example.title}\n\n${example.description}\n\n${code("tsx", example.code)}`).join("\n\n")}

## Parts

| Part | Props | Description |
| --- | --- | --- |
${primitive.parts.map((row) => `| ${[row.part, row.props, row.description].map(cell).join(" | ")} |`).join("\n")}

## Accessibility and Layout

${primitive.accessibility}
Preserve the native radios, accessible names, visible focus and the error and status roles when you edit the installed source.
`;
}

export function getWidgetMarkdown(
  widget: WidgetDocConfig,
  environment: InstallEnvironment = process.env,
) {
  if (widget.primitive) return getPrimitiveMarkdown(widget, environment);
  const metadata = widget.installMetadata;
  const commands = installCommandsFor(widget.registryName, environment);
  const guide = widget.guide!;
  return `# ${widget.name}

${widget.description}

Documentation: ${SITE_URL}/components/${widget.slug}
Source: ${REPOSITORY_URL} (MIT)

## Prerequisites

${REQUIREMENTS_MARKDOWN}
Installed code uses your local shadcn components and theme tokens. No Sentimeter account or runtime package is required.

## Installation

${commands ? packageManagers.map((manager) => `### ${manager}\n\n${code("sh", commands[manager])}`).join("\n\n") : INSTALL_COMING_SOON}

Adds ${listFiles(metadata.widgetFiles)}: a pattern and the feedback primitive it is built from.
shadcn dependencies: ${metadata.shadcnDependencies.join(", ")}.${metadata.packageDependencies.length ? `\nPackage dependencies: ${metadata.packageDependencies.join(", ")}.` : ""}

## Local example

${code("tsx", getUsageSnippet(widget))}

This completes locally: nothing is sent or stored.

${
  widget.examples.length
    ? `## Examples\n\n${widget.examples
        .map(
          (example) =>
            `### ${example.title}\n\n${example.description}\n\n${code("tsx", getUsageSnippet(widget, example.props))}`,
        )
        .join("\n\n")}\n\n`
    : ""
}## Your backend

${code("tsx", getUsageSnippet(widget, undefined, "custom"))}

Implement /api/feedback in your own app. Validate untrusted input, enforce your app's authentication and abuse protection, and persist before returning success. That endpoint is not supplied by Sentimeter.

${guide.payload}

## Behavior

${guide.behavior.join("\n\n")}

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
${widget.props.map((row) => `| ${[row.prop, row.type, row.defaultValue, row.description].map(cell).join(" | ")} |`).join("\n")}

## Composition

${guide.composition}

## Accessibility and Layout

Provide at least 288px of container width. ${guide.accessibility}
Preserve accessible names, visible keyboard focus, disabled states, and success/error announcements when customizing installed source.
`;
}

// The job an agent is asked to do, then the page that answers it.
const whenToUse: Array<[job: string, name: string, path: string]> = [
  ["Rate an experience with emoji faces", "Emoji Feedback", "emoji-feedback"],
  ["Rate from one to five stars", "Star Rating", "star-rating"],
  ["Ask how likely users are to recommend you (NPS)", "NPS", "nps"],
  ["Collect bug reports and ideas", "Feedback Form", "feedback-form"],
  ["Ask several questions in a row", "Survey", "survey"],
  [
    "Rate an AI or chat answer, and ask why it was bad",
    "Response Feedback",
    "response-feedback",
  ],
  [
    "Ask what went wrong after a failed request",
    "Toast Feedback",
    "toast-feedback",
  ],
  [
    "Let readers report or correct selected text",
    "Selection Feedback",
    "selection-feedback",
  ],
  [
    "Keep a feedback button on every page",
    "Floating feedback button",
    "patterns/floating-feedback",
  ],
  [
    "Ask if a docs page or help article helped",
    "Was this helpful?",
    "patterns/was-this-helpful",
  ],
  [
    "Ask why a user is cancelling",
    "Cancel-flow survey",
    "patterns/cancel-flow-survey",
  ],
];

export function getAgentIndex(environment: InstallEnvironment = process.env) {
  const live = installCommandsLive(environment);
  return `# Sentimeter

> Feedback components for your shadcn app, so users can tell you the moment something goes wrong. Open source: install the source with the shadcn CLI and save answers to your own backend.

${REQUIREMENTS_LINE} Also TypeScript and a configured shadcn app. ${REQUIREMENTS_UPGRADE} ${COMPONENTS_REQUIREMENT} Public demos run locally without sending or storing feedback. Pass a custom submit handler to save feedback; without one, submission completes locally.

## When to use Sentimeter

Use it when a React app with shadcn/ui needs to ask its users something and save the answer. Pick by the job:

${whenToUse.map(([job, name, path]) => `- ${job}: [${name}](${SITE_URL}/components/${path}/markdown)`).join("\n")}

It is not a fit for apps without React, Tailwind CSS v4 and shadcn/ui, or if you need a hosted inbox or analytics: Sentimeter stores nothing.

Rules for agents:

- Read the component's Markdown page before writing code. It has the props, the payload and an example submit handler. Where the example leaves the save as a comment, write it.
- Pass a submit handler that saves to the app's own backend, and throw when the save fails so the user sees the error and can retry. Without a handler nothing is saved.
- Edit the installed source to change copy or layout, instead of wrapping it or rebuilding it.

## Getting Started

- [Introduction](${SITE_URL}/components/introduction/markdown): What Sentimeter is, and how components differ from patterns.
- [Installation](${SITE_URL}/components/getting-started/markdown): Prerequisites, installation, custom persistence, errors, and accessibility.
- [Design System](${SITE_URL}/design-system): Typography, semantic color, spacing, components, page patterns, and feedback composition.
- [Component Catalog](${SITE_URL}/components): Try ratings, Feedback Form, Survey, and feedback on answers, errors, and selected text.
- [Repository](${REPOSITORY_URL}): Canonical source, MIT license, and contributor guidance.

## Component Documentation (Markdown)

${widgetDocs.map((widget) => `- [${widget.name}](${SITE_URL}/components/${widget.slug}/markdown): ${widget.description}`).join("\n")}

## Patterns (Markdown)

A pattern installs a ready-made host file for one spot in your app and pulls in its feedback component. Pattern source is editable and uses your local shadcn theme. Feedback completes locally unless you pass a custom submit handler; the host owns subscription cancellation.

${blockDocs.map((block) => `- [${block.name}](${SITE_URL}/components/patterns/${block.slug}/markdown): ${block.situationGroup}. ${block.description}${live ? ` Install: \`${installCommandsFor(block.registryName, environment)!.bun}\`.` : ""}`).join("\n")}

## shadcn Namespace and Agents

Add this entry under registries in your existing components.json:

${code("json", namespaceConfig)}

${
  live
    ? `Then use ${namespacedCommandFor("feedback", environment)}. The namespace names registry items, which are not the same as components: Emoji Feedback, Like/Dislike, Star Rating and NPS all install the \`feedback\` item. The items are ${registry.items
        .filter((item) => item.name !== "feedback-system")
        .map((item) => `\`${item.name}\``)
        .join(", ")}.
Full-URL commands in each component document work without namespace configuration.`
    : INSTALL_COMING_SOON
}

## Setup notes

${SETUP_NOTES_MARKDOWN}

Use shadcn's existing MCP integration: https://ui.shadcn.com/docs/mcp. No custom Sentimeter MCP server is needed.
`;
}
