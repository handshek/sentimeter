"use client";

import * as React from "react";
import { Flag, PencilLine } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import {
  Feedback,
  FeedbackCancel,
  FeedbackError,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackThanks,
  FeedbackTitle,
} from "../feedback";

export const SELECTION_QUOTE_MAX_LENGTH = 1000;
const GAP = 8;
const EDGE = 8;
const TOOLBAR_HEIGHT = 40;
const CLOSE_AFTER_MS = 2000;

type Rect = { top: number; bottom: number; left: number; width: number };

export type ReadSelection = { quote: string; rect: Rect; range: Range };

const IGNORED =
  "input,textarea,select,[contenteditable]:not([contenteditable=false]),[data-slot^=feedback],[data-slot^=selection-feedback-]";

function elementOf(node: Node | null) {
  return node instanceof Element ? node : (node?.parentElement ?? null);
}

function rectOf(range: Range, fallback: Element): Rect {
  const box = range.getBoundingClientRect?.();
  if (box && (box.width || box.height)) return box;
  const rects = range.getClientRects?.();
  const last = rects && rects.length ? rects[rects.length - 1] : undefined;
  return last ?? fallback.getBoundingClientRect();
}

/**
 * Returns the quote and position for a selection that sits wholly inside
 * `container`, or null when there is nothing to comment on.
 */
export function readSelection(
  container: Element,
  selection: Selection | null,
): ReadSelection | null {
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null;
  }
  let range = selection.getRangeAt(0);
  const start = elementOf(range.startContainer);
  const end = elementOf(range.endContainer);
  // A triple-click on the last block ends at the start of whatever follows the
  // container; nothing of that is selected, so the range stops at the
  // container's end.
  if (
    start &&
    container.contains(start) &&
    end &&
    !container.contains(end) &&
    range.endOffset === 0
  ) {
    range = range.cloneRange();
    range.setEnd(container, container.childNodes.length);
  }
  const common = elementOf(range.commonAncestorContainer);
  if (!common || !container.contains(common)) return null;
  for (const node of [range.startContainer, range.endContainer]) {
    const element = elementOf(node);
    if (!element || element.closest(IGNORED)) return null;
  }
  const quote = selection.toString().replace(/\s+/g, " ").trim();
  if (!quote) return null;
  return {
    quote:
      quote.length > SELECTION_QUOTE_MAX_LENGTH
        ? `${quote.slice(0, SELECTION_QUOTE_MAX_LENGTH - 1)}…`
        : quote,
    rect: rectOf(range, container),
    range: range.cloneRange(),
  };
}

/**
 * Where a fixed element's coordinates start. It is the viewport unless an
 * ancestor has a transform or filter, as sliding panels and some dialogs do.
 * In the top layer it is always the viewport; this covers browsers without it.
 */
function fixedOrigin(panel: HTMLElement | null) {
  if (!panel) return { top: 0, left: 0 };
  const { top, left } = panel.style;
  panel.style.top = "0px";
  panel.style.left = "0px";
  const rect = panel.getBoundingClientRect();
  panel.style.top = top;
  panel.style.left = left;
  return { top: rect.top, left: rect.left };
}

/** Places a floating panel above the selection, or below near the top. */
export function placeNear(
  rect: Rect,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  preferBelow = false,
) {
  const above = rect.top - GAP - size.height;
  const below = rect.bottom + GAP;
  const fitsAbove = above >= EDGE;
  const fitsBelow = below + size.height <= viewport.height - EDGE;
  const top =
    (preferBelow && fitsBelow) || !fitsAbove
      ? Math.min(below, viewport.height - EDGE - size.height)
      : above;
  const centre = rect.left + rect.width / 2 - size.width / 2;
  const left = Math.min(
    Math.max(EDGE, centre),
    Math.max(EDGE, viewport.width - EDGE - size.width),
  );
  return { top: Math.max(EDGE, top), left };
}

/**
 * Keeps a panel's left edge within `bounds`, so it sits over the wrapper and
 * not off to the side. A panel wider than the bounds starts at their edge.
 */
export function keepInside(
  left: number,
  width: number,
  bounds: { left: number; width: number },
) {
  if (!width) return left;
  const room = bounds.width - width;
  return room < 0
    ? bounds.left
    : Math.min(Math.max(left, bounds.left), bounds.left + room);
}

export type SelectionFeedbackSubmission = {
  kind: "edit" | "report";
  /** The selected text, whitespace collapsed, up to 1000 characters. */
  quote: string;
  /** Empty when the person skipped the note. */
  note: string;
};

export type SelectionFeedbackProps = {
  /** Content people can select from. A selection must start and end inside it. */
  children: React.ReactNode;
  editLabel?: string;
  reportLabel?: string;
  thanks?: React.ReactNode;
  /** Saves the suggestion or report. Throw to show the error and Retry. */
  onSubmit?: (feedback: SelectionFeedbackSubmission) => void | Promise<void>;
  /** Hides the toolbar and ignores new selections. */
  disabled?: boolean;
  className?: string;
};

/**
 * Wraps docs or an answer. Selecting text shows a Suggest edit / Report bar;
 * either opens the feedback card with the quote attached above the note.
 */
export function SelectionFeedback({
  children,
  editLabel = "Suggest edit",
  reportLabel = "Report",
  thanks = "Thanks. We’ll take a look.",
  onSubmit: save,
  disabled = false,
  className,
}: SelectionFeedbackProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  // The top layer draws the panel above any host that would clip it, while
  // it stays in place in the DOM, so modals and focus traps still count it
  // as inside. Opening on mount covers every remount, and runs before
  // placement measures where the panel sits.
  const attachPanel = React.useCallback((node: HTMLDivElement | null) => {
    panelRef.current = node;
    if (typeof node?.showPopover !== "function") return;
    if (!node.matches(":popover-open")) node.showPopover();
  }, []);
  const [picked, setPicked] = React.useState<ReadSelection | null>(null);
  const [kind, setKind] = React.useState<"edit" | "report" | null>(null);
  const [sent, setSent] = React.useState(false);
  const [position, setPosition] = React.useState<{
    top: number;
    left: number;
    /** The wrapper's width, which the card does not outgrow. */
    limit: number;
  }>();
  const kindRef = React.useRef(kind);
  kindRef.current = kind;
  // A request still in flight would otherwise finish into the next report.
  const sendingRef = React.useRef(false);
  // The bar and card unmount on close, so focus needs somewhere to go.
  const returnFocusRef = React.useRef<HTMLElement | null>(null);

  const close = React.useCallback(() => {
    if (sendingRef.current) return;
    const hadFocus = Boolean(
      panelRef.current?.contains(document.activeElement),
    );
    setPicked(null);
    setKind(null);
    setSent(false);
    if (!hadFocus) return;
    const target = returnFocusRef.current;
    (target?.isConnected ? target : containerRef.current)?.focus();
  }, []);

  React.useEffect(() => {
    if (!picked) return;
    const remember = (target: EventTarget | null) => {
      if (
        target instanceof HTMLElement &&
        target !== document.body &&
        !panelRef.current?.contains(target)
      )
        returnFocusRef.current = target;
    };
    remember(document.activeElement);
    const onFocusIn = (event: FocusEvent) => remember(event.target);
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [picked]);

  // The bar follows the live selection until the card is open.
  React.useEffect(() => {
    if (disabled) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (kindRef.current || !containerRef.current) return;
        setPicked(readSelection(containerRef.current, document.getSelection()));
      });
    };
    document.addEventListener("selectionchange", update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", update);
    };
  }, [disabled]);

  React.useLayoutEffect(() => {
    if (!picked) return;
    const place = () => {
      const panel = panelRef.current;
      const rect = picked.range.getBoundingClientRect?.();
      const anchor = rect && (rect.width || rect.height) ? rect : picked.rect;
      const origin = fixedOrigin(panel);
      const spot = placeNear(
        anchor,
        {
          width: panel?.offsetWidth ?? 0,
          height: panel?.offsetHeight || TOOLBAR_HEIGHT,
        },
        { width: window.innerWidth, height: window.innerHeight },
        // Touch devices draw their own menu above a selection.
        window.matchMedia?.("(pointer: coarse)").matches ?? false,
      );
      const bounds = containerRef.current?.getBoundingClientRect();
      setPosition({
        top: spot.top - origin.top,
        // The card stays over the text it quotes rather than hanging off its
        // side; the bar is small enough to sit wherever the selection is.
        left:
          (kindRef.current && bounds
            ? keepInside(spot.left, panel?.offsetWidth ?? 0, bounds)
            : spot.left) - origin.left,
        limit: bounds?.width ?? 0,
      });
    };
    place();
    // The card grows when its note or error opens, so it is placed again.
    const observer =
      typeof ResizeObserver === "function" && panelRef.current
        ? new ResizeObserver(place)
        : null;
    if (panelRef.current) observer?.observe(panelRef.current);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [picked, kind]);

  React.useEffect(() => {
    if (!picked) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [picked, close]);

  // The thank-you shows for a moment, then the card closes itself.
  React.useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(close, CLOSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [sent, close]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      data-slot="selection-feedback"
      className={className}
    >
      {/* A toolbar that appears on its own is not announced, so this says it.
          It sits before the content: a triple-click on the last block ends at
          the next node, and that must not be a part of the widget. */}
      <div
        role="status"
        data-slot="selection-feedback-status"
        className="sr-only"
      >
        {picked && !kind && !disabled ? `${editLabel} or ${reportLabel}` : null}
      </div>
      {children}
      {picked && (kind || !disabled) ? (
        <div
          ref={attachPanel}
          popover="manual"
          data-slot={
            kind ? "selection-feedback-card" : "selection-feedback-bar"
          }
          role={kind ? "dialog" : "toolbar"}
          aria-label={
            kind
              ? kind === "edit"
                ? editLabel
                : reportLabel
              : "Feedback on selection"
          }
          className={cn(
            "fixed z-50 m-0 overflow-visible border-0 bg-transparent p-0 text-foreground",
            kind && "w-84 max-w-[calc(100vw-1rem)]",
          )}
          style={{
            // Undo the popover default that centres it.
            inset: "auto",
            top: position?.top ?? -9999,
            left: position?.left ?? -9999,
            // A card wider than a narrow wrapper would hang outside it, but
            // it stays at least as wide as the 288px the widgets are made for.
            ...(kind && position?.limit
              ? {
                  maxWidth: `min(100vw - 1rem, max(18rem, ${position.limit}px))`,
                }
              : null),
          }}
          // Pressing a button must not clear the selection it describes.
          onMouseDown={(event) => {
            if (!kind) event.preventDefault();
          }}
        >
          {kind ? (
            <Feedback
              defaultValue={kind}
              className="max-w-none shadow-md"
              onSubmit={async ({ note }) => {
                sendingRef.current = true;
                try {
                  await save?.({ kind, quote: picked.quote, note });
                  setSent(true);
                } finally {
                  sendingRef.current = false;
                }
              }}
            >
              <FeedbackTitle>
                {kind === "edit" ? editLabel : reportLabel}
              </FeedbackTitle>
              <Quote>{picked.quote}</Quote>
              <FeedbackNote
                when="always"
                required={kind === "edit"}
                autoFocus
                aria-label={
                  kind === "edit" ? "Suggested change" : "What’s wrong?"
                }
                placeholder={
                  kind === "edit"
                    ? "Suggest a better wording"
                    : "What’s wrong with this? (optional)"
                }
              />
              <FeedbackError />
              <FeedbackFooter>
                <FeedbackCancel
                  onClick={(event) => {
                    event.preventDefault();
                    close();
                  }}
                />
                <FeedbackSend />
              </FeedbackFooter>
              <FeedbackThanks>{thanks}</FeedbackThanks>
            </Feedback>
          ) : (
            // The inline bar's pill: one edge, a soft shadow.
            <div
              onKeyDown={moveAmongButtons}
              className="flex items-center gap-0.5 rounded-full bg-card p-1 text-card-foreground shadow-md ring-1 ring-foreground/8"
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setKind("edit")}
                className="rounded-full"
              >
                <PencilLine aria-hidden="true" />
                {editLabel}
              </Button>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setKind("report")}
                className="rounded-full"
              >
                <Flag aria-hidden="true" />
                {reportLabel}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

// A toolbar is one tab stop; the arrow keys move between its buttons.
function moveAmongButtons(event: React.KeyboardEvent<HTMLElement>) {
  const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>("button"),
  );
  const at = buttons.indexOf(document.activeElement as HTMLElement);
  if (at === -1) return;
  const forward =
    getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
  const step =
    event.key === "ArrowRight"
      ? forward
      : event.key === "ArrowLeft"
        ? -forward
        : 0;
  const to =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (at + step + buttons.length) % buttons.length;
  event.preventDefault();
  buttons[to]?.focus();
}

// The quote is the top half of the note's field, as the faces are in the
// feedback card. A rule marks it as quoted text, and a long selection scrolls
// after four lines rather than being cut off.
function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote
      data-slot="selection-feedback-quote"
      className="rounded-t-lg border border-input bg-muted/50 px-2.75 py-2 text-[0.8125rem] leading-[1.125rem] text-muted-foreground [overflow-wrap:anywhere] group-data-[state=sent]/feedback:hidden group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-(--feedback-focus) group-has-[[data-slot=feedback-note]:focus-visible]/feedback:border-b-input group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-3 group-has-[[data-slot=feedback-note]:focus-visible]/feedback:ring-(--feedback-tint) group-has-[[data-slot=feedback-note]:focus-visible]/feedback:[clip-path:inset(-3px_-3px_0_-3px)]"
    >
      <p className="max-h-18 overflow-y-auto border-s-2 border-foreground/20 ps-2.5 [scrollbar-width:thin]">
        {children}
      </p>
    </blockquote>
  );
}
