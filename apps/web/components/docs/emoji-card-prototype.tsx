"use client";

// PROTOTYPE, throwaway: stacked emoji card variants judged beside the inline
// bar on /components/emoji-feedback. Switch with ?variant= and ?w=. Never merge.

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import {
  EmojiFeedback,
  EmojiFeedbackCancel,
  EmojiFeedbackError,
  EmojiFeedbackFaces,
  EmojiFeedbackFooter,
  EmojiFeedbackNote,
  EmojiFeedbackSend,
  EmojiFeedbackThanks,
  EmojiFeedbackTitle,
} from "@workspace/widgets";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";

// Inline's note focus: a ring-coloured border plus a soft 3px halo, no offset.
// Spread over the faces and the note, with the seam line kept quiet. Written
// out in full so Tailwind finds every class.
const SOFT_FOCUS = {
  faces:
    "group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:ring-3 group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:ring-ring/50 group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:ring-offset-0 group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:border-ring group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:border-b-input group-has-[[data-slot=emoji-feedback-note]:focus-visible]/emoji-feedback:[clip-path:inset(-3px_-3px_0_-3px)]",
  note: "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-0 focus-visible:[clip-path:inset(0_-3px_-3px_-3px)]",
};

type Slots = {
  root?: string;
  title?: string;
  faces?: string;
  note?: string;
  footer?: string;
  cancel?: string;
  send?: string;
};

type Variant = {
  key: string;
  name: string;
  changes: string[];
  slots: Slots;
};

const SEND = "h-8 px-3.5";

const VARIANTS: Variant[] = [
  {
    key: "A",
    name: "Today",
    changes: [
      "What the PR ships now, for comparison",
      "288px, 16px semibold title, 36px buttons, big shadow",
    ],
    slots: {},
  },
  {
    key: "B",
    name: "Inline's sibling",
    changes: [
      "320px, rounded-2xl outer with 12px padding",
      "Faces box radius 6px, so the corners nest like the pill's circles",
      "Small shadow and 14px medium title, exactly the inline bar's",
      "Dark mode: faces and note sit on the card colour, no black well",
      "Footer band like the expanded inline bar",
      "Focus: inline's soft ring around faces and note",
      "Send 32px tall, snug: spinner-only while sending, Retry on failure",
    ],
    slots: {
      root: "max-w-80 gap-3 rounded-2xl p-3 shadow-sm [&>[data-slot=emoji-feedback-note-field]]:-mt-3",
      title: "px-0.5 text-sm leading-5 font-medium tracking-normal",
      faces: cn("rounded-sm dark:bg-card", SOFT_FOCUS.faces),
      note: cn("rounded-b-sm dark:bg-card", SOFT_FOCUS.note),
      footer: "-mx-3 -mb-3 px-3 py-2.5",
      cancel: "h-8 px-3",
      send: SEND,
    },
  },
  {
    key: "C",
    name: "No band",
    changes: [
      "336px, small shadow",
      "15px semibold title",
      "Lighter face borders and dividers",
      "No footer band: Cancel and Send sit in the card under the note",
      "Focus: today's offset ring, now in one piece",
      "Send 32px tall, snug: spinner-only while sending, Retry on failure",
    ],
    slots: {
      root: "max-w-84 gap-3 shadow-sm [&>[data-slot=emoji-feedback-note-field]]:-mt-3",
      title: "text-[0.9375rem] leading-5",
      faces:
        "border-foreground/10 [&>label]:border-foreground/10 dark:border-foreground/12 dark:[&>label]:border-foreground/12",
      note: "border-foreground/10 focus-visible:border-foreground/10 dark:border-foreground/12",
      footer: "mx-0 mb-0 border-t-0 bg-transparent px-0 py-0",
      cancel: "h-8 px-3",
      send: SEND,
    },
  },
  {
    key: "D",
    name: "Roomy",
    changes: [
      "368px, the old card's width, with 20px padding",
      "48px faces",
      "16px semibold title, medium shadow",
      "Footer band",
      "Send 34px tall, snug: spinner-only while sending, Retry on failure",
    ],
    slots: {
      root: "max-w-92 rounded-2xl p-5 shadow-md",
      faces: "[&>label]:h-12",
      footer: "-mx-5 -mb-5 px-5 py-3",
      cancel: "h-8.5 px-3.5",
      send: "h-8.5 px-4",
    },
  },
  {
    key: "D2",
    name: "Roomy, balanced",
    changes: [
      "Roomy, with the padding evened out",
      "16px above the title: its line height adds 4px, so it reads as 20px like the sides",
      "Title 12px above the faces, so it reads as their label",
      "Footer band 16px above and below the buttons, closer to the card's 20px",
    ],
    slots: {
      root: "max-w-92 rounded-2xl px-5 pt-4 pb-5 shadow-md",
      title: "-mb-1",
      faces: "[&>label]:h-12",
      footer: "-mx-5 -mb-5 px-5 py-4",
      cancel: "h-8.5 px-3.5",
      send: "h-8.5 px-4",
    },
  },
  {
    key: "D3",
    name: "Roomy, 16px",
    changes: [
      "Roomy's width and faces, with 16px padding all round",
      "Title 12px above the faces",
      "Footer band 12px above and below, 16px at the sides",
      "Wider faces, since the padding gives back 8px",
    ],
    slots: {
      root: "max-w-92 rounded-2xl p-4 shadow-md",
      title: "-mb-1",
      faces: "[&>label]:h-12",
      footer: "-mx-4 -mb-4 px-4 py-3",
      cancel: "h-8.5 px-3.5",
      send: "h-8.5 px-4",
    },
  },
  {
    key: "E",
    name: "Fewer lines",
    changes: [
      "320px, today's layout with the strokes thinned out",
      "Hairline shadow, lighter face borders and dividers",
      "Footer is a soft fill with no top border",
      "15px semibold title",
      "Focus: inline's soft ring around faces and note",
      "Send 32px tall, snug: spinner-only while sending, Retry on failure",
    ],
    slots: {
      root: "max-w-80 shadow-xs",
      title: "text-[0.9375rem] leading-5",
      faces: cn(
        "border-foreground/10 [&>label]:border-foreground/8 dark:border-foreground/12 dark:[&>label]:border-foreground/10",
        SOFT_FOCUS.faces,
      ),
      note: cn(
        "border-foreground/10 dark:border-foreground/12",
        SOFT_FOCUS.note,
      ),
      footer: "border-t-0 bg-muted/60",
      cancel: "h-8 px-3",
      send: SEND,
    },
  },
];

const WIDTHS = ["auto", "288", "320", "352", "384"] as const;

const pretendToSave = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 700));

function Card({ variant, width }: { variant: Variant; width: string }) {
  const { slots } = variant;
  return (
    <EmojiFeedback
      variant="card"
      onSubmit={pretendToSave}
      className={slots.root}
      style={width === "auto" ? undefined : { maxWidth: `${width}px` }}
    >
      <EmojiFeedbackTitle className={slots.title}>
        How was checkout?
      </EmojiFeedbackTitle>
      <EmojiFeedbackFaces className={slots.faces} />
      <EmojiFeedbackNote
        placeholder="Tell us more (optional)"
        className={slots.note}
      />
      <EmojiFeedbackError />
      <EmojiFeedbackFooter className={slots.footer}>
        <EmojiFeedbackCancel className={slots.cancel} />
        <EmojiFeedbackSend
          className={slots.send}
          {...(variant.key === "A"
            ? {}
            : {
                pendingLabel: <span className="sr-only">Sending</span>,
                retryLabel: "Retry",
              })}
        />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </EmojiFeedback>
  );
}

function Inline() {
  return (
    <EmojiFeedback variant="inline" onSubmit={pretendToSave}>
      <EmojiFeedbackTitle>How was checkout?</EmojiFeedbackTitle>
      <EmojiFeedbackFaces />
      <EmojiFeedbackNote placeholder="Tell us more (optional)" />
      <EmojiFeedbackError />
      <EmojiFeedbackFooter>
        <EmojiFeedbackCancel />
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </EmojiFeedback>
  );
}

function Prototype() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [reset, setReset] = useState(0);
  const index = Math.max(
    0,
    VARIANTS.findIndex((variant) => variant.key === params.get("variant")),
  );
  const variant = VARIANTS[index]!;
  const width = WIDTHS.find((w) => w === params.get("w")) ?? "auto";

  const go = (next: { variant?: string; w?: string }) => {
    const query = new URLSearchParams(params.toString());
    if (next.variant) query.set("variant", next.variant);
    if (next.w) {
      if (next.w === "auto") query.delete("w");
      else query.set("w", next.w);
    }
    router.replace(`${pathname}?${query.toString()}`, { scroll: false });
  };
  const step = (by: number) =>
    go({
      variant: VARIANTS[(index + by + VARIANTS.length) % VARIANTS.length]!.key,
    });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, [contenteditable]") ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
      ) {
        return;
      }
      step(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section aria-label="Stacked card prototype" className="min-w-0">
      <div className="overflow-hidden rounded-xl border border-dashed border-foreground/25">
        <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-foreground/25 bg-card px-3 py-2">
          <span className="font-mono text-xs text-muted-foreground">
            PROTOTYPE · {variant.key} {variant.name}
            {width === "auto" ? "" : ` · ${width}px`}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ml-auto text-muted-foreground"
            onClick={() => setReset((value) => value + 1)}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Reset
          </Button>
        </div>
        <div className="grid min-h-112 place-items-center gap-10 bg-muted/40 px-4 py-12">
          <div
            key={`${variant.key}-${width}-${reset}`}
            className="flex w-full justify-center"
          >
            <Card variant={variant} width={width} />
          </div>
          <div key={`inline-${reset}`} className="flex w-full justify-center">
            <Inline />
          </div>
        </div>
        <ul className="grid gap-1 border-t border-dashed border-foreground/25 bg-card px-4 py-3 text-xs text-muted-foreground">
          {variant.changes.map((change) => (
            <li key={change}>· {change}</li>
          ))}
        </ul>
      </div>

      <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        <div className="flex items-center gap-1 rounded-full bg-foreground p-1 text-background shadow-lg">
          <button
            type="button"
            aria-label="Previous variant"
            onClick={() => step(-1)}
            className="grid size-8 place-items-center rounded-full hover:bg-background/15"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <span className="min-w-36 px-1 text-center font-mono text-xs">
            {variant.key} · {variant.name}
          </span>
          <button
            type="button"
            aria-label="Next variant"
            onClick={() => step(1)}
            className="grid size-8 place-items-center rounded-full hover:bg-background/15"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-background/20" />
          {WIDTHS.map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={w === width}
              onClick={() => go({ w })}
              className={cn(
                "h-8 rounded-full px-2.5 font-mono text-xs text-background/60 hover:bg-background/15 hover:text-background",
                w === width && "bg-background/20 text-background",
              )}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Hidden on the production deployment; shown locally and on Vercel previews. */
export function EmojiCardPrototype() {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production") return null;
  return (
    <Suspense fallback={null}>
      <Prototype />
    </Suspense>
  );
}
