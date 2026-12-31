import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import { CopyButton } from "@/components/docs/copy-button";
import { getBlockDoc } from "@/lib/block-catalog";
import { installCommandsFor } from "@/lib/install-access";

const demo = getBlockDoc("floating-feedback")!;

export function HeroSection() {
  const command = installCommandsFor(demo.registryName)?.bun;
  return (
    <section
      aria-labelledby="introduction"
      className="ds-container grid items-center gap-6 pt-7 pb-16 sm:gap-12 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24"
    >
      <div className="flex min-w-0 flex-col items-start gap-4 sm:gap-5">
        <h1
          id="introduction"
          className="ds-page-title min-[360px]:ds-display max-w-3xl"
        >
          Feedback components for your shadcn app
        </h1>
        <p className="ds-lead max-w-lg text-pretty text-muted-foreground">
          Collect ratings, survey answers, and bug reports with code you own.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button asChild size="lg">
            <Link href="#components">Browse components</Link>
          </Button>
          {!command && (
            <span className="ds-caption text-muted-foreground">
              Installation coming soon
            </span>
          )}
        </div>
        {command && (
          <div className="ds-inset flex w-full flex-wrap items-center gap-2 p-2">
            <code
              className="ds-code min-w-0 flex-1 basis-64 px-2 break-all"
              translate="no"
            >
              {command}
            </code>
            <CopyButton text={command} label="Copy command" />
          </div>
        )}
      </div>
      <figure className="min-w-0 space-y-3 max-[340px]:-mx-2">
        <iframe
          src={`/block-frame/${demo.slug}`}
          title={`${demo.name} demo`}
          className="ds-panel block h-80 w-full sm:h-88"
        />
        <figcaption className="ds-body-sm text-center text-balance text-muted-foreground">
          Try the Feedback button. Nothing is sent.
        </figcaption>
      </figure>
    </section>
  );
}
