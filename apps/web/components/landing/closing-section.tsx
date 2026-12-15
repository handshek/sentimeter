import Link from "next/link";
import { Button } from "@workspace/ui/components/button";

export function ClosingSection() {
  return (
    <section
      aria-labelledby="closing-title"
      className="flex flex-col items-center gap-5 border-t py-20 text-center sm:py-24"
    >
      <h2 id="closing-title" className="ds-section-title">
        Install your first widget
      </h2>
      <p className="ds-lead text-muted-foreground">
        Open source. Copy the source, change it, ship it.
      </p>
      <Button asChild size="lg">
        <Link href="/components">Browse components</Link>
      </Button>
    </section>
  );
}
