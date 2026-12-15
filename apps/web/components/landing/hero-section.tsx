import Link from "next/link";
import { Button } from "@workspace/ui/components/button";

export function HeroSection() {
  return (
    <section
      aria-labelledby="introduction"
      className="ds-container flex flex-col items-center gap-5 pt-16 pb-14 text-center sm:pt-24 sm:pb-20"
    >
      <h1 id="introduction" className="ds-display max-w-3xl text-balance">
        Know why users get stuck, in one tap
      </h1>
      <p className="ds-lead max-w-2xl text-pretty text-muted-foreground">
        Sentimeter is a set of feedback components you install into a shadcn
        app. You own the code, and answers save to your backend.
      </p>
      <Button asChild size="lg">
        <Link href="#components">Browse components</Link>
      </Button>
    </section>
  );
}
