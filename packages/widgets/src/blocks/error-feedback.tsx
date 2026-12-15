"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Feedback,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackSubmission,
} from "../feedback";

/** What a report holds: the note, plus the digest Next.js gave the error. */
export type ErrorReport = FeedbackSubmission & { digest?: string };

// Replace this with your own save, such as a server action. Throw to show the
// error and Retry.
async function sendReport(report: ErrorReport) {
  console.info(
    "[Error page] sendReport saves nothing yet. Replace it to store",
    report,
  );
}

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The boundary swaps the page out from under the person, so focus would be
  // left on <body>; the heading takes it, and a screen reader reads it.
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    // Not <main>: the app's layout owns that landmark, and two are invalid.
    <div className="mx-auto flex min-h-[60vh] w-full max-w-sm flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <div className="flex flex-col items-center gap-2">
        <TriangleAlert
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-heading text-lg font-semibold outline-none"
        >
          Something broke on our side.
        </h1>
        <p className="text-sm text-balance text-muted-foreground">
          Try again, or tell us what you were doing so we can fix it.
        </p>
      </div>
      <Button variant="outline" onClick={reset}>
        Try again
      </Button>
      {/* The error is the subject, so the pick is fixed and only the note is
          asked. The digest matches this error in your server logs; the
          message and stack stay out of the report. */}
      <Feedback
        defaultValue="error"
        onSubmit={(feedback) =>
          sendReport({ ...feedback, digest: error.digest })
        }
        className="text-left"
      >
        <FeedbackTitle>What were you trying to do?</FeedbackTitle>
        {/* With no picker above it, the note takes its own top edge. */}
        <FeedbackNote
          when="always"
          required
          aria-label="What were you trying to do?"
          placeholder="I was exporting my invoices when…"
          className="mt-2 rounded-lg border-t focus-visible:[clip-path:none]"
        />
        <FeedbackError />
        <FeedbackFooter>
          <FeedbackSend />
        </FeedbackFooter>
        <FeedbackThanks>Thanks. We’ll look into it.</FeedbackThanks>
      </Feedback>
    </div>
  );
}
