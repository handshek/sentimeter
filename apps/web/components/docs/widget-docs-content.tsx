"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { RotateCcw, Smartphone } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { Button } from "@workspace/ui/components/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import {
  getUsageSnippet,
  localExampleNote,
  type WidgetDocConfig,
  type WidgetExample,
} from "@/lib/widget-catalog";
import { WidgetInstallCommand } from "./widget-install-command";
import type { InstallCommands } from "@/lib/install-access";
import { WidgetDemo } from "./widget-demo";
import { CodeBlock } from "./code-block";
import { PropsTable } from "./props-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import type { PrimitiveVariant } from "@/lib/emoji-feedback-docs";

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
      <TabsContent
        value="preview"
        forceMount
        hidden={tab !== "preview"}
        className="m-0"
      >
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

function PartsTable({ widget }: { widget: WidgetDocConfig }) {
  return (
    <div
      role="region"
      aria-label={`${widget.name} parts`}
      tabIndex={0}
      className="docs-props ds-panel max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-52">Part</TableHead>
            <TableHead className="w-60">Props</TableHead>
            <TableHead className="min-w-64">Description</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {widget.primitive!.parts.map((row) => (
            <TableRow key={row.part}>
              <TableCell className="ds-code">{row.part}</TableCell>
              <TableCell className="ds-code whitespace-normal break-words text-muted-foreground">
                {row.props}
              </TableCell>
              <TableCell className="ds-body min-w-64 whitespace-normal">
                {row.description}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** A parts primitive: each example is its exact code, and parts replace props. */
function PrimitiveDocsContent({
  widget,
  installCommands,
}: {
  widget: WidgetDocConfig;
  installCommands: InstallCommands | null;
}) {
  const primitive = widget.primitive!;
  const [chosen, setVariant] = useState<PrimitiveVariant>("card");
  // Card-only parts, such as the scale and the survey, have no inline code.
  const variant = primitive.previewCode.inline ? chosen : "card";
  const [phone, setPhone] = useState(false);
  const layout = variant === "inline" ? "inline" : "stacked";

  return (
    <div className="docs-content">
      <section id="preview" aria-label="Live Preview" className="min-w-0">
        <PreviewPanel
          label="Component Example"
          code={primitive.previewCode[variant] ?? primitive.previewCode.card}
          controls={
            <>
              {primitive.previewCode.inline ? (
                <Segmented
                  label="Variant"
                  value={variant}
                  options={[
                    ["card", "Card"],
                    ["inline", "Inline"],
                  ]}
                  onChange={setVariant}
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
                options={{ layout }}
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
      <section aria-labelledby="examples" className="docs-section min-w-0">
        <h2 id="examples" className="ds-section-title">
          Examples
        </h2>
        {primitive.examples.map((example) => (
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
            <PreviewPanel label={example.title} code={example.code}>
              {(reset) => (
                <WidgetDemo
                  widget={widget}
                  exampleId={example.id}
                  reset={reset}
                  framed={false}
                />
              )}
            </PreviewPanel>
          </div>
        ))}
      </section>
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
          Place the parts you want, in the order you want, and delete the rest.
          Without <code>onSubmit</code>, nothing is sent or stored. To save
          feedback, open the Your backend tab.
        </p>
        <Tabs defaultValue="local">
          <TabsList aria-label="Submission Example">
            <TabsTrigger value="local">Local example</TabsTrigger>
            <TabsTrigger value="custom">Your backend</TabsTrigger>
          </TabsList>
          <TabsContent value="local">
            <CodeBlock
              code={
                primitive.previewCode[variant] ?? primitive.previewCode.card
              }
              label="Local example"
            />
          </TabsContent>
          <TabsContent value="custom" className="docs-section">
            <p className="ds-body text-muted-foreground">
              Implement the endpoint in your app. Validate and store the
              feedback before returning success. {primitive.payload}
            </p>
            <CodeBlock
              code={
                primitive.backendCode[variant] ?? primitive.backendCode.card
              }
              label="Your backend"
            />
          </TabsContent>
        </Tabs>
        <div className="space-y-4">
          {primitive.behavior.map((paragraph) => (
            <p key={paragraph} className="ds-body text-muted-foreground">
              {paragraph}
            </p>
          ))}
          <p className="ds-body text-muted-foreground">
            {primitive.accessibility}
          </p>
        </div>
      </section>
      <section aria-labelledby="props" className="docs-section min-w-0">
        <h2 id="props" className="ds-section-title">
          Parts
        </h2>
        <PartsTable widget={widget} />
      </section>
    </div>
  );
}

export function WidgetDocsContent({
  widget,
  installCommands,
}: {
  widget: WidgetDocConfig;
  installCommands: InstallCommands | null;
}) {
  if (widget.primitive) {
    return (
      <PrimitiveDocsContent widget={widget} installCommands={installCommands} />
    );
  }
  return (
    <WidgetDocsContentForProps
      widget={widget}
      installCommands={installCommands}
    />
  );
}

function WidgetDocsContentForProps({
  widget,
  installCommands,
}: {
  widget: WidgetDocConfig;
  installCommands: InstallCommands | null;
}) {
  const { guide } = widget;
  const [phone, setPhone] = useState(false);

  return (
    <div className="docs-content">
      <section id="preview" aria-label="Live Preview" className="min-w-0">
        <PreviewPanel
          label="Component Example"
          code={getUsageSnippet(widget)}
          controls={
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
          }
        >
          {(reset) => (
            <div
              className={cn(
                "mx-auto w-full",
                phone && "max-w-sm border-x border-border",
              )}
            >
              <WidgetDemo widget={widget} reset={reset} framed={false} />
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
          The code matches the preview above. Without <code>onSubmit</code>,
          nothing is sent or stored. To save feedback, open the Your backend
          tab. The pattern is one file you own: edit its words and parts there.
        </p>
        <Tabs defaultValue="local">
          <TabsList aria-label="Submission Example">
            <TabsTrigger value="local">Local example</TabsTrigger>
            <TabsTrigger value="custom">Your backend</TabsTrigger>
          </TabsList>
          <TabsContent value="local">
            <CodeBlock code={getUsageSnippet(widget)} label="Local example" />
          </TabsContent>
          <TabsContent value="custom" className="docs-section">
            <p className="ds-body text-muted-foreground">
              Implement <code>/api/feedback</code> in your app. Validate the
              feedback and store it before returning success. {guide?.payload}
            </p>
            <CodeBlock
              code={getUsageSnippet(widget, undefined, "custom")}
              label="Your backend"
            />
          </TabsContent>
        </Tabs>
        <div className="space-y-4">
          {guide?.behavior.map((paragraph) => (
            <p key={paragraph} className="ds-body text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </div>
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
