import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import {
  getUsageSnippet,
  namespaceConfig,
  SITE_URL,
  widgetDocs,
} from "@/lib/widget-catalog";
import {
  REQUIREMENTS_LINE,
  SETUP_NOTES,
  SHADCN_INSTALL_URL,
  SHADCN_TAILWIND_V4_URL,
  SHADCN_UPDATE_COMMAND,
  TAILWIND_UPGRADE_COMMAND,
  TAILWIND_UPGRADE_URL,
} from "@/lib/requirements";
import { InlineCode } from "@/components/docs/inline-code";
import { CopyButton } from "@/components/docs/copy-button";
import { CodeBlock } from "@/components/docs/code-block";
import { WidgetInstallCommand } from "@/components/docs/widget-install-command";
import {
  installCommandsFor,
  LOCKED_COMMAND,
  namespacedCommandFor,
} from "@/lib/install-access";
import { DocsPage } from "fumadocs-ui/layouts/notebook/page";
import {
  ACCESSIBILITY_NOTES,
  BACKEND_NOTES,
  GETTING_STARTED_LEAD,
  getGettingStartedMarkdown,
  LOCAL_BEHAVIOR,
  LOCAL_COMPLETION,
  PAYLOAD_VALUES,
  SUBMIT_PAYLOAD,
} from "@/lib/getting-started";
import { gettingStartedSections } from "@/lib/docs-navigation";

const description =
  "Add an accessible feedback component to your React and shadcn/ui app with the shadcn CLI, then connect your own backend. No Sentimeter account required.";
import { socialMetadata } from "@/lib/og";

export const metadata: Metadata = {
  title: "Install a feedback component in shadcn/ui",
  description,
  alternates: { canonical: "/components/getting-started" },
  ...socialMetadata({
    title: "Install a feedback component in shadcn/ui · Sentimeter",
    description,
    path: "/components/getting-started",
    card: { title: "Install your first component", description },
  }),
};

export default function GettingStartedPage() {
  const widget = widgetDocs[0]!;
  const namespaced = namespacedCommandFor(widget.registryName);
  return (
    <DocsPage role="main" tabIndex={-1} toc={gettingStartedSections}>
      <header className="docs-header">
        <p className="ds-eyebrow text-muted-foreground">Installation</p>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="ds-page-title">Install your first component.</h1>
          <CopyButton
            text={getGettingStartedMarkdown()}
            label="Copy as Markdown"
            className="px-2 text-xs sm:px-3 sm:text-sm"
          />
        </div>
        <p className="ds-lead text-muted-foreground">{GETTING_STARTED_LEAD}</p>
      </header>
      <div className="docs-content">
        <section aria-labelledby="prerequisites" className="docs-section">
          <h2 id="prerequisites" className="ds-section-title">
            1. Start with a shadcn app
          </h2>
          <p className="ds-body text-muted-foreground">
            <strong className="text-foreground">{REQUIREMENTS_LINE}</strong> You
            also need TypeScript and a configured shadcn project. Sentimeter
            uses your local Button, Textarea, Label, theme tokens, and
            utilities. Follow{" "}
            <a href={SHADCN_INSTALL_URL} className="docs-link">
              shadcn installation
            </a>{" "}
            if your app is not set up yet.
          </p>
          <p className="ds-body text-muted-foreground">
            Tailwind CSS v3 and React 18 are not supported. To upgrade Tailwind,
            run <code>{TAILWIND_UPGRADE_COMMAND}</code> (
            <a href={TAILWIND_UPGRADE_URL} className="docs-link">
              Tailwind upgrade guide
            </a>
            ) and follow{" "}
            <a href={SHADCN_TAILWIND_V4_URL} className="docs-link">
              shadcn’s Tailwind v4 guide
            </a>
            .
          </p>
          <p className="ds-body text-muted-foreground">
            The components need a current shadcn Button and Dialog: the Button
            sizes <code>xs</code> and <code>icon-sm</code>, and the Dialog{" "}
            <code>showCloseButton</code> prop. The CLI keeps a Button or Dialog
            you already have, so if yours is older, run{" "}
            <code>{SHADCN_UPDATE_COMMAND}</code>.
          </p>
          <h3 className="ds-title">Setup notes</h3>
          <ul className="ds-body list-disc space-y-2 ps-5 text-muted-foreground">
            {SETUP_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="install" className="docs-section">
          <h2 id="install" className="ds-section-title">
            2. Install a component
          </h2>
          <p className="ds-body text-muted-foreground">
            This installs Emoji Feedback. Choose{" "}
            <Link href="/components" className="docs-link">
              another component
            </Link>{" "}
            for thumbs or stars. The command adds readable source files, not a
            hosted embed or a runtime Sentimeter package.
          </p>
          <div className="not-prose">
            <WidgetInstallCommand
              commands={installCommandsFor(widget.registryName)}
              metadata={widget.installMetadata}
            />
          </div>
          <div className="not-prose">
            <CodeBlock code={widget.usageSnippet} label="Local Example" />
          </div>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={LOCAL_BEHAVIOR} />
          </p>
          <p className="ds-body text-muted-foreground">
            The component follows your app’s theme. Adjust scoped tokens through
            the{" "}
            <Link href="/design-system/widgets" className="docs-link">
              design system
            </Link>
            . Each installed component includes the same editable recipes.
          </p>
        </section>
        <section aria-labelledby="submission" className="docs-section">
          <h2 id="submission" className="ds-section-title">
            3. Connect your backend
          </h2>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={SUBMIT_PAYLOAD} />
          </p>
          <div className="not-prose">
            <CodeBlock
              code={getUsageSnippet(widget, undefined, "custom")}
              label="Your Backend"
            />
          </div>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={BACKEND_NOTES} />
          </p>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={PAYLOAD_VALUES} />
          </p>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={LOCAL_COMPLETION} />
          </p>
        </section>
        <section aria-labelledby="accessibility" className="docs-section">
          <h2 id="accessibility" className="ds-section-title">
            Keep it accessible
          </h2>
          <p className="ds-body text-muted-foreground">
            <InlineCode text={ACCESSIBILITY_NOTES} />
          </p>
          <Button asChild variant="outline">
            <Link href="/components">Browse components</Link>
          </Button>
        </section>
        <section aria-labelledby="agents" className="docs-section">
          <h2 id="agents" className="ds-section-title">
            Using an AI agent
          </h2>
          <p className="ds-body text-muted-foreground">
            Start with{" "}
            <a href={`${SITE_URL}/llms.txt`} className="docs-link">
              llms.txt
            </a>
            . Each component has a Markdown document and a Copy as Markdown
            action.
            {namespaced ? (
              <>
                {" "}
                For namespaced installation, merge this registries entry into
                your existing <code>components.json</code>; keep the rest of
                your configuration. Full-URL install commands need no namespace
                setup.
              </>
            ) : null}
          </p>
          {namespaced ? (
            <div className="not-prose">
              <CodeBlock
                code={namespaceConfig}
                label="components.json Registry Entry"
                lang="json"
              />
            </div>
          ) : null}
          <div className="not-prose">
            <CodeBlock
              code={namespaced ?? LOCKED_COMMAND}
              label="Namespaced Installation"
              lang="sh"
              locked={!namespaced}
            />
          </div>
          {namespaced ? (
            <p className="ds-body text-muted-foreground">
              Use{" "}
              <a href="https://ui.shadcn.com/docs/mcp" className="docs-link">
                shadcn’s existing MCP integration
              </a>{" "}
              with this namespace. No custom Sentimeter MCP server is required.
            </p>
          ) : null}
        </section>
      </div>
    </DocsPage>
  );
}
