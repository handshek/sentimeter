// Installation prose shared by the page and its Markdown copy. Backticks mark code.
import {
  getUsageSnippet,
  namespaceConfig,
  packageManagers,
  REPOSITORY_URL,
  SITE_URL,
  widgetDocs,
} from "./widget-catalog";
import {
  COMPONENTS_REQUIREMENT,
  REQUIREMENTS_LINE,
  REQUIREMENTS_UPGRADE,
  SETUP_NOTES_MARKDOWN,
  SHADCN_INSTALL_URL,
} from "./requirements";
import {
  INSTALL_COMING_SOON,
  installCommandsFor,
  namespacedCommandFor,
  type InstallEnvironment,
} from "./install-access";

export const GETTING_STARTED_LEAD =
  "Install a component, try it locally, then save feedback using your own backend. You own the source; no Sentimeter account is required.";

export const LOCAL_COMPLETION =
  "Without an `onSubmit` handler, submission completes locally. Nothing is sent or stored, and the answer is logged to the console.";

export const LOCAL_BEHAVIOR = `${LOCAL_COMPLETION} Negative picks ask for an optional comment; other picks submit immediately. The thank-you stays on screen.`;

export const SUBMIT_PAYLOAD =
  "Pass an asynchronous `onSubmit` handler. It receives `{ value, label, tone, note, choices }`: the pick, its visible name, a `negative`, `neutral` or `positive` tone, the trimmed note (empty when skipped), and every pick in order. Resolve only after saving succeeds; throw on failure so users can retry.";

export const BACKEND_NOTES =
  "Implement `/api/feedback` in your own app; Sentimeter does not provide that route. Validate untrusted input, apply your app’s authentication and abuse protection, and persist it before returning a successful response. Notes have no length limit in the component, so enforce one on the server. Send a `Content-Type: application/json` header, as the example does, or servers that need it ignore the body.";

export const PAYLOAD_VALUES =
  "Values: emoji faces and stars use 1–5, thumbs use 1 for Yes and 2 for No, and NPS uses 0–10. Floating feedback and Feedback Form send `bug`, `idea` or `other`; Report a problem sends `broken`, `confusing` or `other`. Only Floating feedback and Report a problem add `page`. With several picks on one question, `value` and `label` carry the first and `choices` holds all of them. NPS and Survey post to `/api/nps` and `/api/survey` in their examples, so implement those routes if you copy them. Response Feedback and Selection Feedback send their own shapes, described on their pages.";

export const ACCESSIBILITY_NOTES =
  "Keep the accessible reaction names, pressed states, keyboard focus, disabled states, and success/error announcements when editing installed code. Give the component at least 288px of container width. Rating tiles stay on one row at 44 px; the inline layout uses 32 px choices with a 44 px tall hit area. Size follows the container, not the viewport. NPS asks in words first, then shows only that answer's scores, never more than seven 44px tall segments. Arrow keys move focus within a scale; Enter or Space chooses the focused value. Survey reason rows use radio semantics and 44px targets; arrow keys choose the adjacent reason. Home and End do nothing on pickers, and arrow keys wrap. Below 288px of container width, such as at 200% zoom on a phone, the inline layouts overflow. With reduced motion, Sentimeter’s own motion stops, but your shadcn Dialog and Popover keep their scale and slide animations; edit those files to change that.";

const AGENT_NAMESPACE_NOTE =
  "For namespaced installation, merge this registries entry into your existing `components.json`; keep the rest of your configuration. Full-URL install commands need no namespace setup.";

const code = (language: string, source: string) =>
  `\`\`\`${language}\n${source}\n\`\`\``;

export function getGettingStartedMarkdown(
  environment: InstallEnvironment = process.env,
) {
  const widget = widgetDocs[0]!;
  const commands = installCommandsFor(widget.registryName, environment);
  const namespaced = namespacedCommandFor(widget.registryName, environment);
  return `# Install your first component

${GETTING_STARTED_LEAD}

Documentation: ${SITE_URL}/components/getting-started
Source: ${REPOSITORY_URL} (MIT)

## 1. Start with a shadcn app

${REQUIREMENTS_LINE} You also need TypeScript and a configured shadcn project (${SHADCN_INSTALL_URL}). Sentimeter uses your local Button, Textarea, Label, theme tokens, and utilities.

${REQUIREMENTS_UPGRADE}

${COMPONENTS_REQUIREMENT}

Setup notes:

${SETUP_NOTES_MARKDOWN}

## 2. Install a component

This installs ${widget.name}. Choose another component (${SITE_URL}/components) for thumbs or stars. The command adds readable source files, not a hosted embed or a runtime Sentimeter package.

${commands ? packageManagers.map((manager) => `### ${manager}\n\n${code("sh", commands[manager])}`).join("\n\n") : INSTALL_COMING_SOON}

### Local example

${code("tsx", widget.usageSnippet)}

${LOCAL_BEHAVIOR}

The component follows your app’s theme. Adjust scoped tokens through the design system (${SITE_URL}/design-system/widgets). Each installed component includes the same editable recipes.

## 3. Connect your backend

${SUBMIT_PAYLOAD}

${code("tsx", getUsageSnippet(widget, undefined, "custom"))}

${BACKEND_NOTES}

${PAYLOAD_VALUES}

${LOCAL_COMPLETION}

## Keep it accessible

${ACCESSIBILITY_NOTES}

## Using an AI agent

Start with ${SITE_URL}/llms.txt. Each component has a Markdown document and a Copy as Markdown action.${namespaced ? ` ${AGENT_NAMESPACE_NOTE}` : ""}

${namespaced ? `${code("json", namespaceConfig)}\n\n${code("sh", namespaced)}\n\nUse shadcn’s existing MCP integration (https://ui.shadcn.com/docs/mcp) with this namespace. No custom Sentimeter MCP server is required.` : INSTALL_COMING_SOON}
`;
}
