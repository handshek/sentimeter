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
import { CodeBlock } from "@/components/docs/code-block";
import { WidgetInstallCommand } from "@/components/docs/widget-install-command";
import {
  installCommandsFor,
  LOCKED_COMMAND,
  namespacedCommandFor,
} from "@/lib/install-access";
import { DocsPage } from "fumadocs-ui/layouts/notebook/page";
import { gettingStartedSections } from "@/lib/docs-navigation";

export const metadata: Metadata = {
  title: "Install a feedback component in shadcn/ui",
  description:
    "Add an accessible feedback component to your React and shadcn/ui app with the shadcn CLI, then connect your own backend. No Sentimeter account required.",
  alternates: { canonical: "/components/getting-started" },
  openGraph: {
    title: "Install a feedback component in shadcn/ui · Sentimeter",
    url: "/components/getting-started",
  },
};

export default function GettingStartedPage() {
  const widget = widgetDocs[0]!;
  const namespaced = namespacedCommandFor(widget.registryName);
  return (
    <DocsPage role="main" tabIndex={-1} toc={gettingStartedSections}>
      <header className="docs-header">
        <p className="ds-eyebrow text-muted-foreground">
          Installation & integration
        </p>
        <h1 className="ds-page-title">Your first feedback component.</h1>
        <p className="ds-lead text-muted-foreground">
          Install a component, try it locally, then save feedback using your own
          backend. You own the source; no Sentimeter account is required.
        </p>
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
            The widgets need a current shadcn Button and Dialog: the Button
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
              another widget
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
            Without an <code>onSubmit</code> handler, submission completes
            locally. Nothing is sent or stored, and the answer is logged to the
            console. Negative picks ask for an optional comment; other picks
            submit immediately. The thank-you stays on screen.
          </p>
          <p className="ds-body text-muted-foreground">
            The widget follows your app’s theme. Adjust scoped tokens through
            the{" "}
            <Link href="/design-system/widgets" className="docs-link">
              design system
            </Link>
            . Each installed widget includes the same editable recipes.
          </p>
        </section>
        <section aria-labelledby="submission" className="docs-section">
          <h2 id="submission" className="ds-section-title">
            3. Connect your backend
          </h2>
          <p className="ds-body text-muted-foreground">
            Pass an asynchronous <code>onSubmit</code> handler. It receives{" "}
            <code>{"{ value, label, tone, note, choices }"}</code>: the pick,
            its visible name, a <code>negative</code>, <code>neutral</code> or{" "}
            <code>positive</code> tone, the trimmed note (empty when skipped),
            and every pick in order. Resolve only after saving succeeds; throw
            on failure so users can retry.
          </p>
          <div className="not-prose">
            <CodeBlock
              code={getUsageSnippet(widget, undefined, "custom")}
              label="Your Backend"
            />
          </div>
          <p className="ds-body text-muted-foreground">
            Implement <code>/api/feedback</code> in your own app; Sentimeter
            does not provide that route. Validate untrusted input, apply your
            app’s authentication and abuse protection, and persist it before
            returning a successful response. Notes have no length limit in the
            widget, so enforce one on the server. Send a{" "}
            <code>Content-Type: application/json</code> header, as the example
            does, or servers that need it ignore the body.
          </p>
          <p className="ds-body text-muted-foreground">
            Values: emoji faces and stars use 1–5, thumbs use 1 for Yes and 2
            for No, and NPS uses 0–10. Floating feedback and Feedback Form send{" "}
            <code>bug</code>, <code>idea</code> or <code>other</code>; Report a
            problem sends <code>broken</code>, <code>confusing</code> or{" "}
            <code>other</code>. Only Floating feedback and Report a problem add{" "}
            <code>page</code>. With several picks on one question,{" "}
            <code>value</code> and <code>label</code> carry the first and{" "}
            <code>choices</code> holds all of them. NPS and Survey post to{" "}
            <code>/api/nps</code> and <code>/api/survey</code> in their
            examples, so implement those routes if you copy them. Response
            Feedback and Selection Feedback send their own shapes, described on
            their pages.
          </p>
          <p className="ds-body text-muted-foreground">
            Without an <code>onSubmit</code> handler, submission completes
            locally. Nothing is sent or stored, and the answer is logged to the
            console.
          </p>
        </section>
        <section aria-labelledby="accessibility" className="docs-section">
          <h2 id="accessibility" className="ds-section-title">
            Keep it accessible
          </h2>
          <p className="ds-body text-muted-foreground">
            Keep the accessible reaction names, pressed states, keyboard focus,
            disabled states, and success/error announcements when editing
            installed code. Give the widget at least 288px of container width.
            Rating tiles stay on one row at 44 px; the inline layout uses 32 px
            choices with a 44 px tall hit area. Size follows the container, not
            the viewport. NPS asks in words first, then shows only that
            answer&apos;s scores, never more than seven 44px tall segments.
            Arrow keys move focus within a scale; Enter or Space chooses the
            focused value. Survey reason rows use radio semantics and 44px
            targets; arrow keys choose the adjacent reason. Home and End do
            nothing on pickers, and arrow keys wrap. Below 288px of container
            width, such as at 200% zoom on a phone, the inline layouts overflow.
            With reduced motion, Sentimeter’s own motion stops, but your shadcn
            Dialog and Popover keep their scale and slide animations; edit those
            files to change that.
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
            . Each widget has a Markdown document and a Copy as Markdown action.
            For namespaced installation, merge this registries entry into your
            existing <code>components.json</code>; keep the rest of your
            configuration. Full-URL install commands need no namespace setup.
          </p>
          <div className="not-prose">
            <CodeBlock
              code={namespaceConfig}
              label="components.json Registry Entry"
              lang="json"
            />
          </div>
          <div className="not-prose">
            <CodeBlock
              code={namespaced ?? LOCKED_COMMAND}
              label="Namespaced Installation"
              lang="sh"
              locked={!namespaced}
            />
          </div>
          <p className="ds-body text-muted-foreground">
            Use{" "}
            <a href="https://ui.shadcn.com/docs/mcp" className="docs-link">
              shadcn’s existing MCP integration
            </a>{" "}
            with this namespace. No custom Sentimeter MCP server is required.
          </p>
        </section>
      </div>
    </DocsPage>
  );
}
