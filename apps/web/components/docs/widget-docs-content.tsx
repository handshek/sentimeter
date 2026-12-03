"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { RotateCcw, Smartphone } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import {
  feedbackFormContextDescription,
  feedbackFormCompletionDescription,
  surveyOptionsDescription,
  surveyCompletionDescription,
  getCompoundSnippet,
  getUsageSnippet,
  isRatingWidget,
  localExampleNote,
  type WidgetDemoOptions,
  type WidgetDocConfig,
  type WidgetExample,
} from "@/lib/widget-catalog";
import { WidgetInstallCommand } from "./widget-install-command";
import type { InstallCommands } from "@/lib/install-access";
import { WidgetDemo } from "./widget-demo";
import { CodeBlock } from "./code-block";
import { PropsTable } from "./props-table";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  // Radio-group keyboard: one tab stop, arrow keys move and select.
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const index = options.findIndex(([option]) => option === value);
    const next = options[(index + step + options.length) % options.length]!;
    onChange(next[0]);
    event.currentTarget
      .querySelector<HTMLElement>(`[data-value="${next[0]}"]`)
      ?.focus();
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-lg bg-muted p-0.5"
      onKeyDown={onKeyDown}
    >
      {options.map(([option, text]) => (
        <Button
          key={option}
          type="button"
          role="radio"
          data-value={option}
          aria-checked={value === option}
          tabIndex={value === option ? 0 : -1}
          variant="ghost"
          className={cn(
            "text-muted-foreground",
            value === option && "bg-background text-foreground shadow-sm",
          )}
          onClick={() => onChange(option)}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}

/** Preview and Code tabs with Reset, shared by the main preview and examples. */
function PreviewPanel({
  label,
  code,
  controls,
  children,
}: {
  label: string;
  code: string;
  controls?: ReactNode;
  children: (reset: number) => ReactNode;
}) {
  const [tab, setTab] = useState("preview");
  const [reset, setReset] = useState(0);
  return (
    <Tabs
      value={tab}
      onValueChange={setTab}
      className="gap-0 overflow-hidden rounded-xl border"
    >
      <div className="flex flex-wrap items-center gap-2 border-b bg-card p-2">
        <TabsList aria-label={label}>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {controls}
          <Button
            type="button"
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => {
              setTab("preview");
              setReset((value) => value + 1);
            }}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>
      <TabsContent value="preview" className="m-0">
        <div className="bg-muted/40">{children(reset)}</div>
      </TabsContent>
      <TabsContent value="code" className="m-0">
        <CodeBlock code={code} label={`${label} code`} />
      </TabsContent>
    </Tabs>
  );
}

function WidgetExamples({ widget }: { widget: WidgetDocConfig }) {
  if (!widget.examples.length) return null;
  return (
    <section aria-labelledby="examples" className="docs-section min-w-0">
      <h2 id="examples" className="ds-section-title">
        Examples
      </h2>
      {widget.examples.map((example: WidgetExample) => (
        <div
          key={example.id}
          id={`example-${example.id}`}
          className="min-w-0 space-y-3 scroll-mt-24"
        >
          <div className="space-y-1">
            <h3 className="ds-heading">{example.title}</h3>
            <p className="ds-body text-muted-foreground">
              {example.description}
            </p>
          </div>
          <PreviewPanel
            label={example.title}
            code={getUsageSnippet(widget, example.props)}
          >
            {(reset) => (
              <WidgetDemo
                widget={widget}
                options={example.props}
                exampleId={example.id}
                reset={reset}
                framed={false}
              />
            )}
          </PreviewPanel>
        </div>
      ))}
    </section>
  );
}

export function WidgetDocsContent({
  widget,
  installCommands,
}: {
  widget: WidgetDocConfig;
  installCommands: InstallCommands | null;
}) {
  const rating = isRatingWidget(widget);
  const { guide } = widget;
  const defaults = widget.example;
  const [options, setOptions] = useState<WidgetDemoOptions>(defaults);
  const [phone, setPhone] = useState(false);
  function updateOptions(next: Partial<WidgetDemoOptions>) {
    setOptions((current) => ({ ...current, ...next }));
  }

  return (
    <div className="docs-content">
      <section id="preview" aria-label="Live Preview" className="min-w-0">
        <PreviewPanel
          label="Widget Example"
          code={getUsageSnippet(widget, options)}
          controls={
            <>
              {rating ? (
                <Segmented
                  label="Layout"
                  value={options.layout}
                  options={[
                    ["stacked", "Stacked"],
                    ["inline", "Inline"],
                  ]}
                  onChange={(layout) => updateOptions({ layout })}
                />
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Phone width"
                aria-pressed={phone}
                className={cn("max-sm:hidden", phone && "bg-accent")}
                onClick={() => setPhone((value) => !value)}
              >
                <Smartphone aria-hidden="true" className="size-4" />
              </Button>
            </>
          }
        >
          {(reset) => (
            <div
              className={cn(
                "mx-auto w-full",
                phone && "max-w-sm border-x border-border",
              )}
            >
              <WidgetDemo
                widget={widget}
                options={options}
                reset={reset}
                framed={false}
              />
            </div>
          )}
        </PreviewPanel>
        <p className="ds-caption px-1 pt-3 text-muted-foreground">
          {localExampleNote}
        </p>
      </section>
      <WidgetExamples widget={widget} />
      <section aria-labelledby="installation" className="docs-section min-w-0">
        <h2 id="installation" className="ds-section-title">
          Installation
        </h2>
        <WidgetInstallCommand
          commands={installCommands}
          metadata={widget.installMetadata}
        />
      </section>
      <section aria-labelledby="usage" className="docs-section min-w-0">
        <h2 id="usage" className="ds-section-title">
          Usage
        </h2>
        <p className="ds-body text-muted-foreground">
          The code matches the preview above. Without a <code>submit</code>{" "}
          handler, nothing is sent or stored. To save feedback, open the Your
          backend tab, or read{" "}
          <Link
            href="/components/getting-started#submission"
            className="docs-link"
          >
            Connect your backend
          </Link>{" "}
          for errors and retries.
        </p>
        <Tabs defaultValue="local">
          <TabsList aria-label="Submission Example">
            <TabsTrigger value="local">Local example</TabsTrigger>
            <TabsTrigger value="custom">Your backend</TabsTrigger>
          </TabsList>
          <TabsContent value="local">
            <CodeBlock
              code={getUsageSnippet(widget, options)}
              label="Local example"
            />
          </TabsContent>
          <TabsContent value="custom" className="docs-section">
            <p className="ds-body text-muted-foreground">
              Implement <code>/api/feedback</code> in your app. Validate the
              payload and persist it before returning success.{" "}
              {guide ? (
                guide.payload
              ) : (
                <>
                  The payload includes <code>location</code> and{" "}
                  <code>widgetType</code>,{" "}
                  {rating ? (
                    <>
                      <code>value</code> and optional <code>text</code>.
                    </>
                  ) : widget.preview === "survey" ? (
                    <>
                      the chosen string <code>value</code> and optional{" "}
                      <code>text</code>.
                    </>
                  ) : (
                    <>
                      <code>text</code> and <code>context</code>.
                    </>
                  )}
                </>
              )}
            </p>
            <CodeBlock
              code={getUsageSnippet(widget, options, "custom")}
              label="Your backend"
            />
          </TabsContent>
        </Tabs>
        {rating ? (
          <Accordion type="single" collapsible>
            <AccordionItem value="compound">
              <AccordionTrigger className="min-h-11">
                Compose the parts yourself
              </AccordionTrigger>
              <AccordionContent>
                <CodeBlock
                  code={getCompoundSnippet(widget)}
                  label="Compound Example"
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        ) : guide ? (
          <div className="space-y-4">
            {guide.behavior.map((paragraph) => (
              <p key={paragraph} className="ds-body text-muted-foreground">
                {paragraph}
              </p>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="ds-body text-muted-foreground">
              {widget.preview === "survey"
                ? surveyOptionsDescription
                : feedbackFormContextDescription}
            </p>
            <p className="ds-body text-muted-foreground">
              {widget.preview === "survey"
                ? surveyCompletionDescription
                : feedbackFormCompletionDescription}
            </p>
          </div>
        )}
      </section>
      <section aria-labelledby="props" className="docs-section min-w-0">
        <h2 id="props" className="ds-section-title">
          Props
        </h2>
        <PropsTable name={widget.name} rows={widget.props} />
      </section>
    </div>
  );
}
