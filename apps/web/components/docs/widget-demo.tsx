"use client";

import { useEffect, useRef, useState } from "react";
import { FeedbackForm } from "@workspace/widgets/blocks/feedback-form";
import { ResponseFeedback } from "@workspace/widgets/blocks/response-feedback";
import { SelectionFeedback } from "@workspace/widgets/blocks/selection-feedback";
import { Button } from "@workspace/ui/components/button";
import { RotateCcw } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import {
  exampleScenes,
  type WidgetDemoOptions,
  type WidgetDocConfig,
  type WidgetExampleProps,
} from "@/lib/widget-catalog";
import { EmojiFeedbackExample } from "./emoji-feedback-example";
import { NpsExample } from "./nps-example";
import { SurveyExample } from "./survey-example";
import { DemoPayload, pretendToSave } from "./demo-payload";

/** Whether the demo is sending, so Reset waits for it. */
type WidgetState = "idle" | "submitting";

type DemoRun = {
  revision: number;
  state: WidgetState;
  payload?: object;
};

type DemoOptions = WidgetDemoOptions & WidgetExampleProps;

type WidgetDemoProps = {
  widget: Pick<WidgetDocConfig, "slug" | "preview" | "name" | "example">;
  options?: Partial<DemoOptions>;
  /** The catalog example this demo shows; the toast frame loads it by id. */
  exampleId?: string;
  /** Increment to restart the example from a control outside the frame. */
  reset?: number;
  /** Drops the frame and its Reset when a surrounding toolbar draws them. */
  framed?: boolean;
};

/** The one frame every live example renders in. */
export function WidgetDemo({
  widget,
  options,
  exampleId = "preview",
  reset = 0,
  framed = true,
}: WidgetDemoProps) {
  const resolved: DemoOptions = { ...widget.example, ...options };
  const key = `${widget.slug}:${exampleId}:${JSON.stringify(resolved)}`;
  return (
    <WidgetDemoInstance
      key={key}
      widget={widget}
      options={resolved}
      exampleId={exampleId}
      reset={reset}
      framed={framed}
    />
  );
}

function DemoWidget({
  widget,
  options,
  exampleId,
  onStateChange,
  onSaved,
}: {
  widget: WidgetDemoProps["widget"];
  options: DemoOptions;
  exampleId: string;
  onStateChange: (state: WidgetState) => void;
  onSaved?: (payload: object) => void;
}) {
  const { preview } = widget;
  const { layout, title } = options;
  // Tracks the send through the block's own onSubmit, so Reset waits for it.
  const save = async (payload: object) => {
    onStateChange("submitting");
    try {
      await pretendToSave();
      onSaved?.(payload);
    } finally {
      onStateChange("idle");
    }
  };
  switch (preview) {
    case "emoji":
    case "thumbs":
    case "star":
      return (
        <EmojiFeedbackExample
          id={exampleId}
          picker={
            preview === "emoji"
              ? "faces"
              : preview === "star"
                ? "stars"
                : "thumbs"
          }
          variant={layout === "inline" ? "inline" : "card"}
          onStateChange={(state) =>
            onStateChange(state === "sending" ? "submitting" : "idle")
          }
          onSaved={onSaved}
        />
      );
    case "nps":
      return <NpsExample id={exampleId} onSubmit={save} onSaved={onSaved} />;
    case "survey":
      return <SurveyExample id={exampleId} onSubmit={save} />;
    case "response":
      return (
        <div className="flex w-full max-w-md flex-col gap-3 text-left">
          <div className="ds-body flex flex-col gap-2 text-muted-foreground">
            {exampleScenes.answer.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <ResponseFeedback
            reasons={options.reasons}
            responseId={options.responseId}
            onSubmit={save}
          />
        </div>
      );
    case "toast":
      // A frame gives the fixed toast its own viewport, window events, and
      // clicks, so it can't escape the preview or react to the docs page.
      return (
        <iframe
          src={`/widget-frame/${widget.slug}/${exampleId}`}
          title={`${widget.name} preview`}
          className="h-[28rem] w-full rounded-lg border bg-background"
        />
      );
    case "selection": {
      const article = options.scene === "article";
      return (
        <div className="flex w-full max-w-md flex-col gap-3 text-left">
          <p className="ds-caption text-muted-foreground">
            {article ? exampleScenes.articleHint : exampleScenes.selectionHint}
          </p>
          <SelectionFeedback
            editLabel={options.editLabel}
            reportLabel={options.reportLabel}
            onSubmit={save}
          >
            {article ? (
              <article className="ds-body flex flex-col gap-2">
                <h4 className="ds-heading">{exampleScenes.article.title}</h4>
                {exampleScenes.article.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </article>
            ) : (
              <p className="ds-body">{exampleScenes.selection}</p>
            )}
          </SelectionFeedback>
        </div>
      );
    }
    default:
      return (
        <FeedbackForm
          {...(title === undefined ? {} : { title })}
          placeholder={options.placeholder}
          defaultKind={options.defaultKind}
          user={options.user}
          onSubmit={save}
        />
      );
  }
}

function WidgetDemoInstance({
  widget,
  options,
  exampleId,
  reset,
  framed,
}: {
  widget: WidgetDemoProps["widget"];
  options: DemoOptions;
  exampleId: string;
  reset: number;
  framed: boolean;
}) {
  const { preview } = widget;
  const anchoredRating =
    !framed && ["emoji", "thumbs", "star", "nps"].includes(preview);
  const hasScene = preview === "response" || preview === "selection";
  const [{ revision, state, payload }, setRun] = useState<DemoRun>({
    revision: 0,
    state: "idle",
  });
  const container = useRef<HTMLDivElement>(null);
  const focusAfterReset = useRef(false);

  useEffect(() => {
    if (!focusAfterReset.current) return;
    container.current
      ?.querySelector<HTMLElement>(
        // A survey's opening slide comes first, so its Start takes focus.
        '[data-slot="survey-start"], button[aria-pressed], [role="radio"], input[type="radio"], textarea',
      )
      ?.focus();
    focusAfterReset.current = false;
  }, [revision]);

  function restart() {
    focusAfterReset.current = true;
    setRun((current) => ({ revision: current.revision + 1, state: "idle" }));
  }

  function updateRun(changes: Partial<Omit<DemoRun, "revision">>) {
    // A pending save can settle after Reset has opened a fresh example.
    setRun((current) =>
      current.revision === revision ? { ...current, ...changes } : current,
    );
  }

  // Option changes remount this instance; only a new outside Reset restarts it.
  const seenReset = useRef(reset);
  useEffect(() => {
    if (reset === seenReset.current) return;
    seenReset.current = reset;
    restart();
  }, [reset]);

  return (
    <>
      <div
        role="group"
        aria-label={`${widget.name} example`}
        className={cn(
          "@container relative flex w-full min-w-0 justify-center",
          anchoredRating
            ? "items-start py-8 sm:py-10"
            : "min-h-64 items-center",
          preview === "toast" && "p-4",
          !anchoredRating && preview !== "toast" && "py-10",
          framed ? "ds-inset pt-14 pb-8" : "bg-background",
        )}
      >
        <div
          ref={container}
          className={cn(
            "flex w-full min-w-0 justify-center @lg:px-8",
            hasScene ? "px-4 @sm:px-6" : "px-1.5 @xs:px-3",
          )}
        >
          <DemoWidget
            key={revision}
            widget={widget}
            options={options}
            exampleId={exampleId}
            onStateChange={(state) => updateRun({ state })}
            onSaved={framed ? undefined : (payload) => updateRun({ payload })}
          />
        </div>
        {framed ? (
          <Button
            type="button"
            variant="ghost"
            className="absolute top-2 right-2 text-muted-foreground"
            onClick={restart}
            disabled={state === "submitting"}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </Button>
        ) : null}
      </div>
      {payload ? <DemoPayload payload={payload} /> : null}
    </>
  );
}
