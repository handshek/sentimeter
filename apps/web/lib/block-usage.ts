import type { BlockSlug } from "./block-catalog";

// Server Components can pass server actions to these Client Components, but
// not ordinary functions, so every example keeps its handlers in a
// "use server" file.

/** Where each block goes in a host app, shown in the block page's Code tab. */
export const blockUsage: Record<BlockSlug, string> = {
  "floating-feedback": `// app/actions.ts
"use server";

import type { FloatingFeedbackReport } from "@/components/sentimeter/blocks/floating-feedback";

export async function saveReport({ value, note, page }: FloatingFeedbackReport) {
  // Save the kind (bug, idea or other), the note and the page it came from.
}

// app/layout.tsx
import { saveReport } from "@/app/actions";
import { FloatingFeedback } from "@/components/sentimeter/blocks/floating-feedback";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <FloatingFeedback onSubmit={saveReport} />
      </body>
    </html>
  );
}`,
  "report-problem": `// app/actions.ts
"use server";

import type { ProblemReport } from "@/components/sentimeter/blocks/report-problem";

export async function saveReport({ value, note, page }: ProblemReport) {
  // Save the kind (broken, confusing or other), the note and the page.
}

// components/site-header.tsx
import { saveReport } from "@/app/actions";
import { ReportProblem } from "@/components/sentimeter/blocks/report-problem";

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between">
      <Logo />
      <ReportProblem onSubmit={saveReport} />
    </header>
  );
}`,
  "error-feedback": `// app/actions.ts
"use server";

import type { ErrorReport } from "@/app/error";

export async function saveErrorReport({ note, digest }: ErrorReport) {
  // Save the note; the digest matches the error in your server logs.
}

// app/error.tsx is installed for you as a Client Component. Delete its
// placeholder sendReport and import your server action in its place:
import { saveErrorReport as sendReport } from "@/app/actions";`,
  "was-this-helpful": `// app/actions.ts
"use server";

import type { FeedbackSubmission } from "@/components/ui/feedback";

export async function saveAnswer({ value, note }: FeedbackSubmission) {
  // Save the answer (1 is Yes, 2 is No) and the optional note with the page.
}

// app/docs/[slug]/page.tsx
import { saveAnswer } from "@/app/actions";
import { WasThisHelpful } from "@/components/sentimeter/blocks/was-this-helpful";

export default function DocPage() {
  return (
    <article>
      {/* …your content */}
      <WasThisHelpful onSubmit={saveAnswer} />
    </article>
  );
}`,
  "after-task-rating": `// app/actions.ts
"use server";

import type { FeedbackSubmission } from "@/components/ui/feedback";

export async function saveRating({ value, note }: FeedbackSubmission) {
  // Save the rating (value, 1 to 5) and the optional note with the order.
}

// app/checkout/success/page.tsx
import { saveRating } from "@/app/actions";
import { AfterTaskRating } from "@/components/sentimeter/blocks/after-task-rating";

export default function CheckoutSuccess() {
  return <AfterTaskRating onSubmit={saveRating} />;
}`,
  "cancel-flow-survey": `// app/actions.ts
"use server";

import type { FeedbackSubmission } from "@/components/ui/feedback";

export async function saveReason({ value, note }: FeedbackSubmission) {
  // Save the reason (such as "too-expensive") and the optional note.
}

export async function cancelSubscription() {
  // Cancel the plan with your billing provider.
}

// app/settings/billing/page.tsx
import { cancelSubscription, saveReason } from "@/app/actions";
import { CancelFlowSurvey } from "@/components/sentimeter/blocks/cancel-flow-survey";

export default function Billing() {
  return (
    <CancelFlowSurvey
      endsOn="30 Nov"
      onSubmit={saveReason}
      cancelPlan={cancelSubscription}
    />
  );
}`,
};
