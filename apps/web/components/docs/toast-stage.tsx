"use client";

import { useEffect, useState } from "react";
import {
  ToastFeedback,
  reportProblem,
  type ToastFeedbackSubmission,
} from "@workspace/widgets/blocks/toast-feedback";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { exampleScenes, type WidgetExampleProps } from "@/lib/widget-catalog";
import { DemoPayload, pretendToSave } from "./demo-payload";

/** ToastFeedback's once-per-session flag. */
const toastShownKey = "sentimeter:toast-feedback-shown";

// The site mounts no toast of its own, and every preview frame shares the
// tab's sessionStorage. Clearing the flag lets each frame offer the toast once
// per mount instead of once for the whole page.
function allowToast() {
  try {
    sessionStorage.removeItem(toastShownKey);
  } catch {
    // Without storage the toast already limits itself per mount.
  }
}

function Lines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {widths.map((width) => (
        <span key={width} className={cn("h-2 rounded-full bg-muted", width)} />
      ))}
    </div>
  );
}

/** A small app with ToastFeedback mounted once, rendered alone in a frame. */
export function ToastStage({ options }: { options: WidgetExampleProps }) {
  const [payload, setPayload] = useState<ToastFeedbackSubmission>();
  useEffect(() => {
    allowToast();
    // Another frame may have set the shared flag since this one loaded. A
    // press comes before the click that dead-click detection counts.
    document.addEventListener("pointerdown", allowToast, true);
    document.addEventListener("mousedown", allowToast, true);
    return () => {
      document.removeEventListener("pointerdown", allowToast, true);
      document.removeEventListener("mousedown", allowToast, true);
    };
  }, []);
  const fetchScene = options.scene === "fetch";

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-5">
        <span className="ds-label">Acme</span>
        <span className="size-7 rounded-full bg-muted" />
      </div>
      <div className="flex flex-1 flex-col items-start gap-4 p-6">
        <p className="ds-title">Settings</p>
        <div className="w-full max-w-sm">
          <Lines widths={["w-2/5", "w-4/5", "w-3/5"]} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            allowToast();
            reportProblem(
              new Error(
                fetchScene
                  ? exampleScenes.saveError
                  : exampleScenes.simulateError,
              ),
            );
          }}
        >
          {fetchScene ? exampleScenes.saveLabel : exampleScenes.simulateLabel}
        </Button>
        <p className="ds-caption text-muted-foreground">
          {options.detectDeadClicks === false
            ? exampleScenes.onceHint
            : `${exampleScenes.deadClickHint} ${exampleScenes.onceHint}`}
        </p>
        {payload ? <DemoPayload payload={payload} /> : null}
      </div>
      <ToastFeedback
        detectDeadClicks={options.detectDeadClicks}
        message={options.message}
        actionLabel={options.actionLabel}
        onSubmit={async (feedback) => {
          await pretendToSave();
          setPayload(feedback);
        }}
      />
    </div>
  );
}
