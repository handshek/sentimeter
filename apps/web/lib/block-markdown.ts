import { blockUsage } from "./block-usage";
import {
  getBlockFiles,
  getBlockImportPath,
  type BlockDocConfig,
} from "./block-catalog";
import { packageManagers, REPOSITORY_URL } from "./widget-catalog";
import { REQUIREMENTS_MARKDOWN } from "./requirements";
import {
  INSTALL_COMING_SOON,
  installCommandsFor,
  namespacedCommandFor,
  type InstallEnvironment,
} from "./install-access";

const cell = (value: string) => value.replace(/\|/g, "\\|").replace(/\n/g, " ");

const blockBehavior: Record<BlockDocConfig["slug"], string> = {
  "floating-feedback":
    "The host chooses the corner. Desktop uses a popover; phones use a bottom sheet. The card asks What's on your mind? with Bug, Idea and Other; a pick opens a note with its own prompt, and Send waits for words. onSubmit receives the pick, the note and the page path. About two seconds after the thank-you appears, the container closes and focus returns to the Feedback pill.",
  "report-problem":
    "The Report a problem button opens a feedback card in a dialog. It asks What went wrong? with Broken, Confusing and Other; a pick opens a note with its own prompt, and Send waits for words. onSubmit receives the pick, the note and the page path. About two seconds after the thank-you appears, the dialog closes and focus returns to the trigger.",
  "error-feedback":
    "Install into a Next.js App Router app. The default export receives error and reset from Next.js. Try again calls reset. The card asks What were you trying to do? with an open note. Replace the file's sendReport with your own save; the report carries the note and the error's digest, never its message or stack.",
  "was-this-helpful":
    "Place the inline thumbs after a docs page, help article, or AI answer. It asks Was this helpful? A thumbs-down opens an optional note; a thumbs-up shows Send alone.",
  "after-task-rating":
    "The host controls when this pattern mounts, such as after checkout completes. It shows Order placed and asks How was checkout? Awful or Bad opens an optional note; other faces show Send alone.",
  "cancel-flow-survey":
    "The dialog asks Cancel your Pro plan? and shows the plan end date and five reasons as radio rows. Each reason opens an optional note with its own prompt, such as What would make it worth the price? for Too expensive. Keep my plan closes the dialog and neither saves nor cancels anything. Cancel plan saves the reason through onSubmit, then runs the host's cancelPlan; if either throws, the dialog shows the error and Retry. The thank-you closes the dialog after about two seconds.",
};

export function getBlockMarkdown(
  block: BlockDocConfig,
  environment: InstallEnvironment = process.env,
) {
  const commands = installCommandsFor(block.registryName, environment);
  const namespaced = namespacedCommandFor(block.registryName, environment);
  return `# ${block.name}

${block.description}

Kind: ${block.kind}
Situation: ${block.situationGroup}
Source: ${REPOSITORY_URL} (MIT)

## Installation

${REQUIREMENTS_MARKDOWN}

The pattern installs readable host-local source and pulls in its Sentimeter component and shadcn dependencies through registryDependencies.

${commands ? packageManagers.map((manager) => `### ${manager}\n\n\`\`\`sh\n${commands[manager]}\n\`\`\``).join("\n\n") : INSTALL_COMING_SOON}

Pattern files:

${getBlockFiles(block)
  .map((file) => `- \`${file}\``)
  .join("\n")}

${namespaced ? `The URL commands work without a namespace listing. The planned namespaced command is \`${namespaced}\`; it requires a listed namespace or a matching registries entry in components.json.` : ""}

## Use in your app

${blockBehavior[block.slug]}

Save feedback to your backend through your own handler. Without one, the feedback component completes locally and sends or stores nothing. Sentimeter supplies no backend endpoint. Preserve the component's pending, retry, and confirmation behavior when editing the installed file.

## Usage

Import \`${block.exportName}\`${block.defaultExport ? " (the default export)" : ""} from \`${getBlockImportPath(block)}\`.${block.payloadType ? ` Its payload type is \`${block.payloadType}\`, exported from the same file.` : ""}

\`\`\`tsx
${blockUsage[block.slug]}
\`\`\`

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
${block.props.map((row) => `| ${[row.prop, row.type, row.defaultValue, row.description].map(cell).join(" | ")} |`).join("\n")}

## Accessibility and layout

The pattern inherits the host's shadcn theme. Keep at least 288px of space for feedback components, 44px interaction targets, visible keyboard focus, and focus return when a container closes. The feedback component owns its thank-you; the pattern owns its surrounding container.
`;
}
