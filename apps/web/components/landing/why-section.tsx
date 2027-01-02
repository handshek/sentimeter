"use client";

import { useState } from "react";
import { Button } from "@workspace/ui/components/button";
import { FeedbackForm } from "@workspace/widgets/blocks/feedback-form";

export function WhySection() {
  const [attempt, setAttempt] = useState(0);

  return (
    <section
      aria-labelledby="why-title"
      className="ds-container grid items-center gap-8 pb-24 sm:pb-28 lg:grid-cols-[3fr_2fr] lg:gap-12"
    >
      <div className="space-y-3">
        <h2 id="why-title" className="ds-section-title">
          Your app will break. Let users tell you.
        </h2>
        <p className="ds-lead max-w-2xl text-pretty text-muted-foreground">
          Customers can report a failed payment without leaving checkout.
        </p>
      </div>
      <FeedbackForm
        key={attempt}
        className="justify-self-center"
        title="Try the feedback form"
        contact={false}
        autoFocus={attempt > 0}
        onSubmit={() => undefined}
        thanks={
          <>
            Thanks for trying the demo!
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAttempt(attempt + 1)}
            >
              Try again
            </Button>
          </>
        }
      />
    </section>
  );
}
