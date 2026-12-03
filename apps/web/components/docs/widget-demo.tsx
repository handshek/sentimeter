"use client";

import { useEffect, useRef, useState } from "react";
import {
  FeedbackForm,
  LikeDislike,
  NpsScore,
  ResponseFeedback,
  SelectionFeedback,
  StarRating,
  Survey,
  type ThumbGlyphs,
  type WidgetState,
} from "@workspace/widgets";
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
  // Any option change starts a fresh example.
  const key = `${widget.slug}:${JSON.stringify(resolved)}`;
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
}: {
  widget: WidgetDemoProps["widget"];
  options: DemoOptions;
  exampleId: string;
  onStateChange: (state: WidgetState) => void;
}) {
  const { preview } = widget;
  const { layout, size, followUp, title, description } = options;
  const rating = { layout, size, followUp, onStateChange };
  const text = {
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
  };
  switch (preview) {
    case "emoji":
      return (
        <EmojiFeedbackExample
          id={exampleId}
          variant={layout === "inline" ? "inline" : "card"}
          onStateChange={(state) =>
            onStateChange(state === "sending" ? "submitting" : "idle")
          }
        />
      );
    case "thumbs":
      return (
        <LikeDislike
          {...rating}
          {...text}
          glyphs={options.glyphs as ThumbGlyphs | undefined}
        />
      );
    case "star":
      return <StarRating {...rating} {...text} glyph={options.glyph} />;
    case "nps":
      return <NpsScore {...rating} {...text} />;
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
            onStateChange={onStateChange}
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
            onStateChange={onStateChange}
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
    case "survey":
      return (
        <Survey
          {...(title === undefined ? {} : { title })}
          options={options.options}
          onStateChange={onStateChange}
        />
      );
    default:
      return (
        <FeedbackForm
          {...(title === undefined ? {} : { title })}
          {...(options.placeholder === undefined
            ? {}
            : { placeholder: options.placeholder })}
          onStateChange={onStateChange}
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
  const [instance, setInstance] = useState(0);
  const [state, setState] = useState<WidgetState>("idle");
  const container = useRef<HTMLDivElement>(null);
  const focusAfterReset = useRef(false);

  useEffect(() => {
    if (!focusAfterReset.current) return;
    container.current
      ?.querySelector<HTMLElement>(
        'button[aria-pressed], [role="radio"], input[type="radio"], textarea',
      )
      ?.focus();
    focusAfterReset.current = false;
  }, [instance]);

  function restart() {
    focusAfterReset.current = true;
    setState("idle");
    setInstance((value) => value + 1);
  }

  // Option changes remount this instance; only a new outside Reset restarts it.
  const seenReset = useRef(reset);
  useEffect(() => {
    if (reset === seenReset.current) return;
    seenReset.current = reset;
    restart();
  }, [reset]);

  return (
    <div
      role="group"
      aria-label={`${widget.name} example`}
      className={cn(
        "@container relative flex min-h-64 w-full min-w-0 items-center justify-center",
        widget.preview === "toast" ? "p-4" : "py-10",
        framed ? "ds-inset pt-14 pb-8" : "bg-background",
      )}
    >
      <div
        ref={container}
        className="flex w-full min-w-0 justify-center @sm:px-3 @lg:px-8"
      >
        <DemoWidget
          key={instance}
          widget={widget}
          options={options}
          exampleId={exampleId}
          onStateChange={setState}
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
  );
}
