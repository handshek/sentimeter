"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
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
} from "@/lib/widget-catalog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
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
            "text-muted-foreground @max-sm:px-1.5",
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

function useExample() {
  const [id, setId] = useState("preview");

  useEffect(() => {
    function readLink() {
      const { hash } = window.location;
      if (!hash.startsWith("#example-")) return;
      setId(hash.slice("#example-".length));
      document.getElementById("preview")?.scrollIntoView();
    }
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, []);

  function choose(next: string) {
    setId(next);
    const hash = next === "preview" ? "#preview" : `#example-${next}`;
    window.history.replaceState(window.history.state, "", hash);
  }
  return [id, choose] as const;
}

export function WidgetDocsContent({
  widget,
  installCommands,
}: {
  widget: WidgetDocConfig;
  installCommands: InstallCommands | null;
}) {
  const { primitive, guide } = widget;
  const examples = primitive?.examples ?? widget.examples;
  const [id, choose] = useExample();
  const example = examples.find((item) => item.id === id);
  const [chosen, setVariant] = useState<PrimitiveVariant>("card");
  const variant = !example && primitive?.previewCode.inline ? chosen : "card";
  const [phone, setPhone] = useState(false);
  const [tab, setTab] = useState("preview");
  const [reset, setReset] = useState(0);
  const props = example && "props" in example ? example.props : undefined;
  const code =
    example && "code" in example
      ? example.code
      : primitive
        ? (primitive.previewCode[variant] ?? primitive.previewCode.card)
        : getUsageSnippet(widget, props);
  const backend = primitive
    ? (primitive.backendCode[variant] ?? primitive.backendCode.card)
    : getUsageSnippet(widget, props, "custom");
  const docs = primitive ?? guide;

  return (
    <div className="docs-content">
      <section
        id="preview"
        aria-label="Live Preview"
        className="@container min-w-0 scroll-mt-24"
      >
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="gap-0 overflow-hidden rounded-xl border"
        >
          <div
            id="examples"
            className="flex flex-wrap items-center gap-2 border-b bg-card p-2 @max-sm:gap-x-1"
          >
            {examples.length > 0 && (
              <Select value={example?.id ?? "preview"} onValueChange={choose}>
                <SelectTrigger
                  aria-label="Example"
                  className="w-full min-w-0 @xl:w-0 @xl:flex-1"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preview">Default example</SelectItem>
                  {examples.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <TabsList aria-label="Component Example">
              <TabsTrigger className="@max-sm:px-1.5" value="preview">
                Preview
              </TabsTrigger>
              <TabsTrigger className="@max-sm:px-1.5" value="code">
                Code
              </TabsTrigger>
            </TabsList>
            <div className="ml-auto flex items-center gap-1">
              {!example && primitive?.previewCode.inline ? (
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
                className={cn("hidden @lg:inline-flex", phone && "bg-accent")}
                onClick={() => setPhone((value) => !value)}
              >
                <Smartphone aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Reset"
                title="Reset"
                className="text-muted-foreground"
                onClick={() => {
                  setTab("preview");
                  setReset((value) => value + 1);
                }}
              >
                <RotateCcw aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </div>
          <TabsContent
            value="preview"
            forceMount
            hidden={tab !== "preview"}
            className="m-0 bg-muted/40"
          >
            <div
              className={cn(
                "mx-auto w-full",
                phone && "max-w-sm border-x border-border",
              )}
            >
              <WidgetDemo
                widget={widget}
                exampleId={example?.id}
                options={
                  primitive
                    ? { layout: variant === "inline" ? "inline" : "stacked" }
                    : props
                }
                reset={reset}
                framed={false}
              />
            </div>
          </TabsContent>
          <TabsContent value="code" className="m-0">
            <CodeBlock code={code} label="Component Example code" />
          </TabsContent>
        </Tabs>
        <div className="space-y-1 px-1 pt-3 text-muted-foreground">
          {example && <p className="ds-body-sm">{example.description}</p>}
          <p className="ds-caption">{localExampleNote}</p>
        </div>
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
          {primitive
            ? "Choose the parts you need and arrange them in your app."
            : "Edit the pattern’s text and behavior in the installed file."}{" "}
          Open <strong>Your backend</strong> to see how to save feedback.
        </p>
        <Tabs defaultValue="local">
          <TabsList aria-label="Submission Example">
            <TabsTrigger value="local">Example</TabsTrigger>
            <TabsTrigger value="custom">Your backend</TabsTrigger>
          </TabsList>
          <TabsContent value="local">
            <CodeBlock
              code={code}
              label={example?.title ?? "Default example"}
            />
          </TabsContent>
          <TabsContent value="custom" className="docs-section">
            <p className="ds-body text-muted-foreground">
              {primitive && example && "This uses the default example. "}
              Implement the endpoint in your app. Validate and store the
              feedback before returning success. {docs?.payload}
            </p>
            <CodeBlock code={backend} label="Your backend" />
          </TabsContent>
        </Tabs>
        <div className="space-y-4">
          {docs?.behavior.map((paragraph) => (
            <p key={paragraph} className="ds-body text-muted-foreground">
              {paragraph}
            </p>
          ))}
          {primitive && (
            <p className="ds-body text-muted-foreground">
              {primitive.accessibility}
            </p>
          )}
        </div>
      </section>
      <section aria-labelledby="props" className="docs-section min-w-0">
        <h2 id="props" className="ds-section-title">
          {primitive ? "Parts" : "Props"}
        </h2>
        {primitive ? (
          <PartsTable widget={widget} />
        ) : (
          <PropsTable name={widget.name} rows={widget.props} />
        )}
      </section>
    </div>
  );
}
