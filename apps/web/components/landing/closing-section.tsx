import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import { ComposedEmojiFeedback } from "@/components/docs/emoji-feedback-example";

// The page ends on the product itself: a live widget the reader can use, set on
// a hairline grid beside the call to action.
export function ClosingSection() {
  return (
    <section
      aria-labelledby="closing-title"
      className="rounded-2xl bg-muted p-1.5"
    >
      <div className="grid overflow-hidden rounded-xl bg-background lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center gap-5 px-6 py-12 sm:px-12 sm:py-16 lg:px-16">
          <h2 id="closing-title" className="ds-display text-balance">
            Install your first widget
          </h2>
          <p className="ds-lead max-w-md text-pretty text-muted-foreground">
            Try this one. Every widget saves through your own handler, and
            nothing leaves the page until you add one.
          </p>
          <div className="mt-1 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/components">Browse components</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/components/introduction">Read the docs</Link>
            </Button>
          </div>
        </div>
        {/* Tall enough for the widget's open note, so using it never moves the page. */}
        <div className="relative grid min-h-104 place-items-center border-t border-border px-4 py-10 lg:border-t-0 lg:border-l">
          {/* The grid fades out toward the middle, so no line runs behind the widget. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] mask-[radial-gradient(closest-side,transparent_75%,black)] bg-size-[2rem_2rem] bg-center"
          />
          <ComposedEmojiFeedback
            title="How was this page?"
            className="relative w-full max-w-sm"
          />
        </div>
      </div>
    </section>
  );
}
