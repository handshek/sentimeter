import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { ComingSoonLock } from "@/components/docs/coming-soon-lock";
import { installCommandsFor, LOCKED_COMMAND } from "@/lib/install-access";

const stepCode = "ds-code block min-w-0 truncate text-foreground";

function Step({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex min-w-0 flex-1 flex-col gap-2 px-5 py-4 text-left sm:px-6 sm:py-5">
      <span className="ds-eyebrow text-muted-foreground">{label}</span>
      {children}
    </li>
  );
}

// The arrow only restates the order the list already has, so it stays decorative.
function StepArrow() {
  return (
    <li
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center border-y text-muted-foreground max-sm:h-10 sm:w-12 sm:border-x sm:border-y-0"
    >
      <ArrowRight className="size-4 max-sm:rotate-90" />
    </li>
  );
}

function Steps() {
  const install = installCommandsFor("emoji-feedback");
  return (
    <ol
      aria-label="How it works"
      className="flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-card sm:flex-row"
    >
      <Step label="Install">
        {install ? (
          <code className={stepCode} translate="no">
            {install.bun}
          </code>
        ) : (
          <ComingSoonLock label="Install command">
            <code className={stepCode}>{LOCKED_COMMAND}</code>
          </ComingSoonLock>
        )}
      </Step>
      <StepArrow />
      <Step label="Use">
        <code className={stepCode} translate="no">
          {"<EmojiFeedback />"}
        </code>
      </Step>
      <StepArrow />
      <Step label="Save">
        <code className={stepCode} translate="no">
          {"onSubmit={save}"}
        </code>
      </Step>
    </ol>
  );
}

export function HeroSection() {
  return (
    <section
      aria-labelledby="introduction"
      className="ds-container flex flex-col items-center gap-5 pt-16 pb-14 text-center sm:pt-24 sm:pb-20"
    >
      <p className="ds-eyebrow text-muted-foreground">
        Open-source feedback components for shadcn
      </p>
      <h1 id="introduction" className="ds-display max-w-3xl text-balance">
        Know why users get stuck, in one tap
      </h1>
      <p className="ds-lead max-w-2xl text-pretty text-muted-foreground">
        Sentimeter is a set of feedback components you install into a shadcn
        app. You own the code, and answers save to your backend.
      </p>
      <Button asChild size="lg" className="mb-6 sm:mb-8">
        <Link href="#where-you-will-use-them">
          Browse components <ArrowDown aria-hidden="true" className="size-4" />
        </Link>
      </Button>
      <Steps />
    </section>
  );
}
