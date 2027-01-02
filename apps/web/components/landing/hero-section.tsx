import Link from "next/link";
import { Button } from "@workspace/ui/components/button";

export function HeroSection() {
  return (
    <section
      aria-labelledby="introduction"
      className="ds-container flex flex-col items-center gap-4 pt-11 pb-12 text-center sm:gap-5 sm:pt-24 sm:pb-20"
    >
      <h1 id="introduction" className="ds-display max-w-3xl text-balance">
        Feedback components for your shadcn app
      </h1>
      <p className="ds-lead max-w-2xl text-pretty text-muted-foreground">
        So users can tell you the moment something goes wrong.
      </p>
      <Button asChild size="lg">
        <Link href="#components">Browse components</Link>
      </Button>
    </section>
  );
}
