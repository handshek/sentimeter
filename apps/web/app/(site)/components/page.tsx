import type { Metadata } from "next";
import { DocsPage } from "fumadocs-ui/layouts/notebook/page";
import { ComponentGrid } from "@/components/docs/component-grid";

const description =
  "Accessible feedback components for shadcn apps: ratings, NPS, a feedback form, a survey, and feedback on AI answers, errors and selected text.";
import { socialMetadata } from "@/lib/og";

export const metadata: Metadata = {
  title: "Feedback components for shadcn/ui",
  description,
  alternates: { canonical: "/components" },
  ...socialMetadata({
    title: "Feedback components · Sentimeter",
    description,
    path: "/components",
    card: {
      title: "Feedback components",
      description:
        "Ratings, forms, surveys and more. Install the source, own the code.",
    },
  }),
};

export default function ComponentsPage() {
  return (
    <DocsPage role="main" tabIndex={-1} full breadcrumb={{ enabled: false }}>
      <header className="docs-header">
        <h1 className="ds-page-title">Components</h1>
        <p className="ds-lead max-w-prose text-muted-foreground">
          Accessible feedback controls for shadcn apps. Each one installs as
          source files you own.
        </p>
      </header>
      <ComponentGrid />
    </DocsPage>
  );
}
