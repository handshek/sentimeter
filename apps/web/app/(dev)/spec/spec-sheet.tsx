"use client";

import * as React from "react";
import {
  Feedback,
  FeedbackCancel,
  FeedbackDescription,
  FeedbackError,
  FeedbackFaces,
  FeedbackOption,
  FeedbackOptions,
  FeedbackScale,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
  type FeedbackValue,
} from "@workspace/widgets/feedback";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { SurveySheet } from "./survey-sheet";

const SLOT = "feedback";
const LAYOUTS = ["card", "inline"] as const;
const STATES = ["idle", "picked", "sending", "error", "sent"] as const;
const WIDTHS = ["natural", "288"] as const;

type Layout = (typeof LAYOUTS)[number];
type SpecState = (typeof STATES)[number];

const REASONS = (
  <>
    <FeedbackOption
      value="too-expensive"
      notePlaceholder="What would make it worth the price?"
    >
      Too expensive
    </FeedbackOption>
    <FeedbackOption value="not-working" notePlaceholder="What didn’t work?">
      Something didn’t work
    </FeedbackOption>
    <FeedbackOption value="missing-feature" notePlaceholder="What’s missing?">
      Missing a feature I need
    </FeedbackOption>
    <FeedbackOption
      value="switching"
      notePlaceholder="What are you switching to?"
    >
      Switching to another tool
    </FeedbackOption>
    <FeedbackOption value="other">Other</FeedbackOption>
  </>
);

type Picker = {
  name: string;
  title: string;
  description?: string;
  picker: React.ReactNode;
  layouts: readonly Layout[];
  /** What the picked state starts with; a second value is ticked after. */
  picks: readonly FeedbackValue[];
  note: React.ComponentProps<typeof FeedbackNote>["placeholder"];
};

const ALL = LAYOUTS;
const WHAT_COULD_BE_BETTER = "What could be better? (optional)";

const PICKERS: Picker[] = [
  {
    name: "Faces",
    title: "How was this page?",
    picker: <FeedbackFaces />,
    layouts: ALL,
    picks: [2],
    note: WHAT_COULD_BE_BETTER,
  },
  {
    name: "Stars",
    title: "Rate this answer",
    picker: <FeedbackStars />,
    layouts: ALL,
    picks: [2],
    note: WHAT_COULD_BE_BETTER,
  },
  {
    name: "Thumbs",
    title: "Was this helpful?",
    picker: <FeedbackThumbs />,
    layouts: ALL,
    picks: [2],
    note: WHAT_COULD_BE_BETTER,
  },
  {
    name: "Scale",
    title: "How likely are you to recommend Acme?",
    picker: <FeedbackScale />,
    layouts: ["card"],
    picks: [3],
    note: ([choice]) =>
      choice?.tone === "positive"
        ? "What do you love most? (optional)"
        : "What would make it a 10? (optional)",
  },
  {
    name: "Options",
    title: "Why are you leaving?",
    description: "Pick one.",
    picker: <FeedbackOptions>{REASONS}</FeedbackOptions>,
    layouts: ALL,
    picks: ["too-expensive"],
    note: "Tell us more (optional)",
  },
  {
    name: "Options multiple",
    title: "What would you like to see next?",
    description: "Pick all that apply.",
    picker: <FeedbackOptions multiple>{REASONS}</FeedbackOptions>,
    layouts: ["card"],
    picks: ["not-working", "missing-feature"],
    note: undefined,
  },
];

const neverSettles = () => new Promise<void>(() => {});
const SUBMIT: Record<SpecState, () => Promise<void>> = {
  idle: async () => {},
  picked: async () => {},
  sending: neverSettles,
  error: async () => {
    throw new Error("Couldn’t send.");
  },
  sent: async () => {},
};

function Specimen({
  spec,
  layout,
  state,
}: {
  spec: Picker;
  layout: Layout;
  state: SpecState;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [first, ...more] = spec.picks;
  // Further picks, sending, error and sent are reached the way a person
  // reaches them: by ticking options and pressing Send on a picked widget.
  React.useEffect(() => {
    if (state === "idle") return;
    for (const value of more) {
      ref.current
        ?.querySelector<HTMLInputElement>(`input[value="${value}"]`)
        ?.click();
    }
    if (state === "picked") return;
    ref.current
      ?.querySelector<HTMLButtonElement>(`[data-slot="${SLOT}-send"]`)
      ?.click();
    // Runs once per specimen, as a person would.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div ref={ref} className="flex min-w-0">
      <Feedback
        variant={layout}
        defaultValue={state === "idle" ? null : first}
        onSubmit={SUBMIT[state]}
      >
        <FeedbackTitle>{spec.title}</FeedbackTitle>
        {spec.description ? (
          <FeedbackDescription>{spec.description}</FeedbackDescription>
        ) : null}
        {spec.picker}
        <FeedbackNote placeholder={spec.note} />
        <FeedbackError />
        <FeedbackFooter>
          <FeedbackCancel />
          <FeedbackSend />
        </FeedbackFooter>
        <FeedbackThanks />
      </Feedback>
    </div>
  );
}

type Box = { width: number; height: number };
type Measured = {
  idle: Box;
  open: Box;
  sent: Box;
  titleType: string;
  cell: Box;
  hitHeight: number;
  icon: Box;
  note: number;
  send: number;
};

const round = (value: number) => Math.round(value * 10) / 10;
const box = (element: Element | null | undefined): Box => {
  const rect = element?.getBoundingClientRect();
  return { width: round(rect?.width ?? 0), height: round(rect?.height ?? 0) };
};
const size = ({ width, height }: Box) => `${width} × ${height}`;

function specimen(picker: string, layout: Layout, state: SpecState) {
  return document.querySelector(
    `[data-spec="${picker}/${layout}/${state}/natural"] [data-slot="${SLOT}"]`,
  );
}

function measure(picker: string, layout: Layout): Measured {
  const idle = specimen(picker, layout, "idle");
  const open = specimen(picker, layout, "picked");
  const title = idle?.querySelector(`[data-slot="${SLOT}-title"]`);
  const cell = idle?.querySelector(
    `[data-slot="${SLOT}-choice"], [data-slot="${SLOT}-option"]`,
  );
  const type = title ? getComputedStyle(title) : null;
  const after = cell ? getComputedStyle(cell, "::after") : null;
  const cellBox = box(cell);
  return {
    idle: box(idle),
    open: box(open),
    sent: box(specimen(picker, layout, "sent")),
    titleType: type
      ? `${type.fontSize} / ${type.lineHeight} · ${type.fontWeight}`
      : "missing",
    cell: cellBox,
    hitHeight: after
      ? round(
          cellBox.height -
            (parseFloat(after.top) || 0) -
            (parseFloat(after.bottom) || 0),
        )
      : cellBox.height,
    icon: box(cell?.querySelector("svg")),
    note: box(open?.querySelector(`[data-slot="${SLOT}-note"]`)).height,
    send: box(open?.querySelector(`[data-slot="${SLOT}-send"]`)).height,
  };
}

type Check = { label: string; detail: string; pass: boolean };

function checks(
  picker: string,
  card: Measured,
  inline: Measured | undefined,
): Check[] {
  const same = (label: string, a: string, b: string): Check => ({
    label: `${picker} · ${label} matches`,
    detail: a === b ? a : `card ${a} vs inline ${b}`,
    pass: a === b,
  });
  const fits = Array.from(
    document.querySelectorAll(
      `[data-spec^="${picker}/"][data-spec$="/288"] [data-slot="${SLOT}"]`,
    ),
  ).filter((root) => root.scrollWidth > root.clientWidth + 1);
  return [
    ...(inline
      ? [
          same("title type", card.titleType, inline.titleType),
          same("icon size", size(card.icon), size(inline.icon)),
        ]
      : []),
    {
      label: `${picker} · hit area at least 44px`,
      detail: inline
        ? `card ${card.hitHeight}px, inline ${inline.hitHeight}px`
        : `card ${card.hitHeight}px`,
      pass: card.hitHeight >= 44 && (inline?.hitHeight ?? 44) >= 44,
    },
    {
      label: `${picker} · card keeps its width open and sent`,
      detail: `${card.idle.width}, ${card.open.width}, ${card.sent.width}`,
      pass:
        card.idle.width === card.open.width &&
        card.open.width === card.sent.width,
    },
    {
      label: `${picker} · nothing overflows at 288px`,
      detail: fits.length ? `${fits.length} overflowing` : "all fit",
      pass: fits.length === 0,
    },
  ];
}

function Measurements() {
  const [rows, setRows] = React.useState<
    { picker: string; layout: Layout; measured: Measured }[]
  >([]);
  const [results, setResults] = React.useState<Check[]>([]);

  const run = React.useCallback(() => {
    const next = PICKERS.flatMap(({ name, layouts }) =>
      layouts.map((layout) => ({
        picker: name,
        layout,
        measured: measure(name, layout),
      })),
    );
    setRows(next);
    setResults(
      PICKERS.flatMap(({ name }) => {
        const card = next.find((r) => r.picker === name && r.layout === "card");
        const inline = next.find(
          (r) => r.picker === name && r.layout === "inline",
        );
        return card ? checks(name, card.measured, inline?.measured) : [];
      }),
    );
  }, []);

  React.useEffect(() => {
    // Waits for fonts and the entrance fades, which change sizes.
    const timer = setTimeout(run, 600);
    window.addEventListener("resize", run);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", run);
    };
  }, [run]);

  const failures = results.filter((check) => !check.pass).length;

  return (
    <section className="grid gap-4">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-semibold">Measurements</h2>
        <p
          role="status"
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            failures
              ? "bg-destructive/10 text-destructive"
              : "bg-foreground/5 text-muted-foreground",
          )}
        >
          {results.length === 0
            ? "Measuring…"
            : failures
              ? `${failures} parity ${failures === 1 ? "check fails" : "checks fail"}`
              : `All ${results.length} parity checks pass`}
        </p>
        <Button variant="outline" size="xs" onClick={run} className="ms-auto">
          Measure again
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-background">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              {[
                "Widget",
                "Idle",
                "Open",
                "Sent",
                "Title",
                "Cell",
                "Hit",
                "Icon",
                "Note",
                "Send",
              ].map((heading) => (
                <th key={heading} className="px-3 py-2 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ picker, layout, measured }) => (
              <tr
                key={`${picker}-${layout}`}
                className="border-b last:border-0"
              >
                <td className="px-3 py-2 font-medium">
                  {picker} · {layout}
                </td>
                <td className="px-3 py-2">{size(measured.idle)}</td>
                <td className="px-3 py-2">{size(measured.open)}</td>
                <td className="px-3 py-2">{size(measured.sent)}</td>
                <td className="px-3 py-2">{measured.titleType}</td>
                <td className="px-3 py-2">{size(measured.cell)}</td>
                <td className="px-3 py-2">{measured.hitHeight}</td>
                <td className="px-3 py-2">{size(measured.icon)}</td>
                <td className="px-3 py-2">{measured.note}</td>
                <td className="px-3 py-2">{measured.send}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-1 text-xs">
        {results.map((check) => (
          <li key={check.label} className="flex gap-2">
            <span
              className={cn(
                "w-10 font-medium",
                check.pass ? "text-muted-foreground" : "text-destructive",
              )}
            >
              {check.pass ? "Pass" : "Fail"}
            </span>
            <span>{check.label}</span>
            <span className="text-muted-foreground">{check.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SpecSheet() {
  return (
    <main className="grid gap-12 bg-muted/40 p-8">
      <header className="flex items-start gap-6">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold">Widget spec sheet</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Every picker in every layout and state, at its natural width and in
            a 288px container. Switch the theme to check the other one. Local
            only: production builds return 404.
          </p>
        </div>
        <div className="ms-auto">
          <ThemeToggle />
        </div>
      </header>
      <Measurements />
      <SurveySheet />
      {PICKERS.map((spec) =>
        spec.layouts.map((layout) => (
          <section key={`${spec.name}-${layout}`} className="grid gap-4">
            <h2 className="text-base font-semibold">
              {spec.name} · {layout}
            </h2>
            <div className="grid grid-cols-[5rem_repeat(2,max-content)] items-start gap-x-6 gap-y-4">
              <span />
              {WIDTHS.map((width) => (
                <span key={width} className="text-xs text-muted-foreground">
                  {width === "288" ? "288px container" : "Natural width"}
                </span>
              ))}
              {STATES.map((state) => (
                <React.Fragment key={state}>
                  <span className="pt-3 text-xs text-muted-foreground">
                    {state}
                  </span>
                  {WIDTHS.map((width) => (
                    <div
                      key={width}
                      data-spec={`${spec.name}/${layout}/${state}/${width}`}
                      className={cn(
                        "rounded-lg bg-background p-4",
                        width === "288" ? "w-80" : "w-110",
                      )}
                    >
                      <div className={width === "288" ? "w-72" : undefined}>
                        <Specimen spec={spec} layout={layout} state={state} />
                      </div>
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </section>
        )),
      )}
    </main>
  );
}
