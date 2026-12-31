"use client";

import { useState } from "react";
import { Monitor, RotateCcw, Smartphone } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { cn } from "@workspace/ui/lib/utils";
import type { BlockSlug } from "@/lib/block-catalog";
import { CodeBlock } from "./code-block";
import { CopyButton } from "./copy-button";

// Each block gets room for its open state (popover, dialog) and no more.
const stageHeight: Record<BlockSlug, string> = {
  "floating-feedback": "h-[34rem]",
  "report-problem": "h-[30rem]",
  "error-feedback": "h-[38rem]",
  "was-this-helpful": "h-[28rem]",
  "after-task-rating": "h-[24rem]",
  "cancel-flow-survey": "h-[34rem]",
};

export function BlockPreview({
  slug,
  title,
  installCommand,
  usage,
}: {
  slug: BlockSlug;
  title: string;
  /** Null while install commands are locked; the toolbar then has no copy. */
  installCommand: string | null;
  usage: string;
}) {
  const [tab, setTab] = useState("preview");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [run, setRun] = useState(0);
  return (
    <Tabs
      value={tab}
      onValueChange={setTab}
      className="gap-0 overflow-hidden rounded-xl border"
    >
      <div className="flex flex-wrap items-center gap-2 border-b bg-card p-2">
        <TabsList aria-label={`${title} example`}>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        <div className="ml-auto flex items-center gap-1">
          <div role="group" aria-label="Preview width" className="flex">
            {(
              [
                ["desktop", Monitor, "Desktop width"],
                ["phone", Smartphone, "Phone width"],
              ] as const
            ).map(([value, Icon, label]) => (
              <Button
                key={value}
                type="button"
                variant="ghost"
                size="icon"
                aria-label={label}
                aria-pressed={device === value}
                className={cn(device === value && "bg-accent")}
                onClick={() => setDevice(value)}
              >
                <Icon aria-hidden="true" className="size-4" />
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reload example"
            onClick={() => setRun((value) => value + 1)}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
          </Button>
          {installCommand ? (
            <CopyButton
              text={installCommand}
              label="Copy command"
              className="max-sm:hidden"
            />
          ) : null}
        </div>
      </div>
      <TabsContent
        value="preview"
        forceMount
        hidden={tab !== "preview"}
        className="m-0"
      >
        <div className="flex justify-center bg-muted/40 p-4">
          {/* An iframe gives the block its own viewport, so phone width runs
              the phone layout and dialogs stay inside the preview. */}
          <iframe
            key={run}
            src={`/block-frame/${slug}`}
            title={`${title} preview`}
            className={cn(
              "w-full rounded-lg border bg-background",
              stageHeight[slug],
              device === "phone" && "max-w-[390px]",
            )}
          />
        </div>
      </TabsContent>
      <TabsContent value="code" className="m-0">
        <CodeBlock code={usage} label="Usage" />
      </TabsContent>
    </Tabs>
  );
}
