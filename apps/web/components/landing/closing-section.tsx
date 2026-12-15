import Link from "next/link";
import { Button } from "@workspace/ui/components/button";

// The directory cards' frame: a muted edge around a well, so the ending reads
// as part of the same page rather than loose text.
export function ClosingSection() {
  return (
    <section
      aria-labelledby="closing-title"
      className="rounded-2xl bg-muted p-1.5"
    >
      <div className="flex flex-col items-center gap-5 rounded-xl bg-background px-6 py-16 text-center sm:py-20">
        <h2 id="closing-title" className="ds-section-title text-balance">
          Install your first widget
        </h2>
        <p className="ds-lead text-pretty text-muted-foreground">
          Open source. Copy the source, change it, ship it.
        </p>
        <Button asChild size="lg" className="mt-1">
          <Link href="/components">Browse components</Link>
        </Button>
      </div>
    </section>
  );
}
