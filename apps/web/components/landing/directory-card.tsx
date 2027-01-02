import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DirectoryEntry } from "@/lib/directory";
import { CardPreview } from "./card-preview";

// One card for the landing page and the Components page: a roomy preview well,
// then the title and an arrow. Hover and keyboard focus fade in the same edge
// (opacity) and turn the arrow up and to the right (transform).
export function DirectoryCard({
  entry,
  headingLevel = 3,
}: {
  entry: DirectoryEntry;
  headingLevel?: 2 | 3 | 4;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Link
      href={entry.href}
      aria-label={entry.name}
      className="group relative flex h-full min-w-0 flex-col rounded-2xl bg-muted/60 p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl border border-foreground/8 bg-foreground/5 dark:border-foreground/15 opacity-0 transition-opacity duration-(--ds-duration-normal) ease-(--ds-ease) group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
      />
      <div className="relative h-56 overflow-hidden rounded-xl bg-background sm:h-64">
        <CardPreview id={entry.preview} />
      </div>
      <div className="relative flex items-center justify-between gap-3 px-2.5 pt-3 pb-2">
        <Heading className="ds-label truncate">{entry.name}</Heading>
        <ArrowRight
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform duration-(--ds-duration-normal) ease-(--ds-ease) group-hover:-rotate-45 group-focus-visible:-rotate-45 motion-reduce:transition-none"
        />
      </div>
    </Link>
  );
}
