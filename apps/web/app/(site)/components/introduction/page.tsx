import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DocsPage } from "fumadocs-ui/layouts/notebook/page";
import { Button } from "@workspace/ui/components/button";
import { CopyButton } from "@/components/docs/copy-button";
import {
  getIntroductionMarkdown,
  INTRODUCTION_ABOUT,
  INTRODUCTION_COMPONENTS,
  INTRODUCTION_LEAD,
  INTRODUCTION_PATTERNS,
  introductionSections,
} from "@/lib/introduction";
import { socialMetadata } from "@/lib/og";

export const metadata: Metadata = {
  title: { absolute: "Introduction to Sentimeter" },
  description: INTRODUCTION_LEAD,
  alternates: { canonical: "/components/introduction" },
  ...socialMetadata({
    title: "Introduction · Sentimeter",
    description: INTRODUCTION_LEAD,
    path: "/components/introduction",
    card: { title: "Introduction", description: INTRODUCTION_LEAD },
  }),
};

export default function IntroductionPage() {
  return (
    <DocsPage role="main" tabIndex={-1} toc={introductionSections}>
      <header className="docs-header">
        <p className="ds-eyebrow text-muted-foreground">Introduction</p>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="ds-page-title">Feedback components you own.</h1>
          <CopyButton
            text={getIntroductionMarkdown()}
            label="Copy as Markdown"
            className="px-2 text-xs sm:px-3 sm:text-sm"
          />
        </div>
        <p className="ds-lead text-muted-foreground">{INTRODUCTION_LEAD}</p>
      </header>
      <div className="docs-content">
        <section aria-labelledby="about" className="docs-section">
          <h2 id="about" className="ds-section-title">
            What Sentimeter is
          </h2>
          <p className="ds-body text-muted-foreground">{INTRODUCTION_ABOUT}</p>
        </section>
        <section
          aria-labelledby="components-and-patterns"
          className="docs-section"
        >
          <h2 id="components-and-patterns" className="ds-section-title">
            Components and patterns
          </h2>
          <p className="ds-body text-muted-foreground">
            {INTRODUCTION_COMPONENTS}
          </p>
          <p className="ds-body text-muted-foreground">
            {INTRODUCTION_PATTERNS}
          </p>
        </section>
        <section aria-labelledby="next" className="docs-section">
          <h2 id="next" className="ds-section-title">
            Where to go next
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/components/getting-started">
                Installation{" "}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/components">Components</Link>
            </Button>
          </div>
        </section>
      </div>
    </DocsPage>
  );
}
