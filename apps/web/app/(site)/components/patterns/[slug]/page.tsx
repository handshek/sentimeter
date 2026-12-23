import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsPage } from "fumadocs-ui/layouts/notebook/page";
import { BlockPreview } from "@/components/docs/block-preview";
import { CodeBlock } from "@/components/docs/code-block";
import { CopyButton } from "@/components/docs/copy-button";
import { PropsTable } from "@/components/docs/props-table";
import { WidgetInstallCommand } from "@/components/docs/widget-install-command";
import { blockDocs, getBlockDoc, getBlockFiles } from "@/lib/block-catalog";
import { getBlockMarkdown } from "@/lib/block-markdown";
import { blockUsage } from "@/lib/block-usage";
import { installCommandsFor } from "@/lib/install-access";
import { widgetToc } from "@/lib/docs-navigation";
import { socialMetadata } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const block = getBlockDoc((await params).slug);
  if (!block) notFound();
  // Catalog lines are short; this keeps the search snippet useful.
  const description = `${block.description} A pattern for React and shadcn/ui that installs as source files you own.`;
  return {
    title: `${block.name} pattern for React and shadcn/ui`,
    description,
    ...socialMetadata({
      title: `${block.name} · Sentimeter`,
      description,
      path: `/components/patterns/${block.slug}`,
      card: { title: block.name, description: block.description },
    }),
    alternates: {
      canonical: `/components/patterns/${block.slug}`,
      types: { "text/markdown": `/components/patterns/${block.slug}/markdown` },
    },
  };
}

export function generateStaticParams() {
  return blockDocs.map((block) => ({ slug: block.slug }));
}

export default async function BlockPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const block = getBlockDoc((await params).slug);
  if (!block) notFound();
  const files = getBlockFiles(block);
  const commands = installCommandsFor(block.registryName);

  return (
    <DocsPage
      role="main"
      tabIndex={-1}
      toc={widgetToc}
      breadcrumb={{ enabled: false }}
      tableOfContentPopover={{ enabled: false }}
    >
      <header className="docs-header">
        <p className="ds-eyebrow text-muted-foreground">
          Pattern · {block.situationGroup}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="ds-page-title">{block.name}</h1>
          <CopyButton
            text={getBlockMarkdown(block)}
            label="Copy as Markdown"
            className="px-2 text-xs sm:px-3 sm:text-sm"
          />
        </div>
        <p className="ds-lead text-muted-foreground">{block.description}</p>
      </header>
      <section id="preview" aria-label="Preview" className="mb-12">
        <BlockPreview
          slug={block.slug}
          title={block.name}
          installCommand={commands?.bun ?? null}
          usage={blockUsage[block.slug]}
        />
        <p className="ds-caption mt-3 text-muted-foreground">
          Examples run locally. Nothing is sent or stored.
        </p>
      </section>
      <section aria-labelledby="installation" className="mb-12 space-y-4">
        <h2 id="installation" className="ds-section-title">
          Installation
        </h2>
        <WidgetInstallCommand commands={commands} />
        <p className="ds-body-sm text-muted-foreground">
          Adds{" "}
          {files.map((file, index) => (
            <span key={file}>
              {index > 0 ? ", " : ""}
              <code className="ds-code">{file}</code>
            </span>
          ))}{" "}
          and the component it uses.
        </p>
      </section>
      <section aria-labelledby="usage" className="mb-12 space-y-4">
        <h2 id="usage" className="ds-section-title">
          Usage
        </h2>
        <CodeBlock code={blockUsage[block.slug]} label="Usage" />
      </section>
      <section aria-labelledby="props" className="space-y-4">
        <h2 id="props" className="ds-section-title">
          Props
        </h2>
        <PropsTable name={block.name} rows={block.props} />
      </section>
    </DocsPage>
  );
}
