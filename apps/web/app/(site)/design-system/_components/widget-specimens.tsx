"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { type WidgetSize, type WidgetFollowUp } from "@workspace/widgets";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { ArrowUpRight, Flame, Heart, RotateCcw, Snowflake } from "lucide-react";
import { isCardWidget, widgetDocs } from "@/lib/widget-catalog";
import { WidgetDemo } from "@/components/docs/widget-demo";
import { ComposedEmojiFeedback } from "@/components/docs/emoji-feedback-example";
import { FeedbackChoice } from "@workspace/widgets/feedback";
import { SystemSection, UsageNote } from "./system-section";

const cardWidgets = widgetDocs.filter(isCardWidget);

function SubmissionSpecimen() {
  const [instance, setInstance] = useState(0);
  const attempts = useRef(0);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    setPending(false);
    attempts.current += 1;
    if (attempts.current === 1)
      throw new Error(
        "This is a simulated connection failure. Try submitting again.",
      );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <div className="ds-inset flex min-w-0 flex-col items-center gap-4 px-3 py-4 sm:p-6">
        <ComposedEmojiFeedback
          key={instance}
          picker="stars"
          title="How did the release go?"
          description="Every detail helps us improve the next one."
          onSubmit={submit}
        />
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => {
            attempts.current = 0;
            setInstance((value) => value + 1);
          }}
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Reset scenario
        </Button>
      </div>
      <ol className="space-y-6">
        {[
          [
            "Choose a rating",
            "The choice lifts onto a tile in full color and exposes an accessible pressed state. Cancel clears it.",
          ],
          [
            "Submit once",
            "This local example waits, then shows an intentional connection error. Your selection and comment stay in place.",
          ],
          [
            "Try again",
            "The second attempt succeeds. Confirmation replaces the actions without replacing the entire card.",
          ],
        ].map(([title, description], index) => (
          <li key={title} className="grid grid-cols-[24px_1fr] gap-3">
            <span className="ds-code text-muted-foreground">0{index + 1}</span>
            <div className="space-y-2">
              <h3 className="ds-heading">{title}</h3>
              <p className="ds-body-sm text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LayoutSpecimen() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <figure className="min-w-0 space-y-3">
        <div className="ds-inset flex min-h-80 items-center justify-center px-3 py-6 sm:p-6">
          <ComposedEmojiFeedback
            title="How was getting started?"
            description="A little feedback goes a long way."
          />
        </div>
        <figcaption className="ds-body-sm text-muted-foreground">
          <span className="ds-label text-foreground">Stacked</span> · the
          default. A card with a heading, one recessed well for the faces and
          note, and a ghost Cancel beside Send.
        </figcaption>
      </figure>
      <figure className="min-w-0 space-y-3">
        <div className="ds-inset flex min-h-80 items-center justify-center px-3 py-6 sm:p-6">
          <ComposedEmojiFeedback
            variant="inline"
            title="Was this page helpful?"
          />
        </div>
        <figcaption className="ds-body-sm text-muted-foreground">
          <span className="ds-label text-foreground">Inline</span> ·{" "}
          <code className="ds-code">variant=&quot;inline&quot;</code>. A
          one-line bar for docs footers and toolbars. A pick opens the note
          below it; a sent response collapses it again.
        </figcaption>
      </figure>
    </div>
  );
}

function GlyphSpecimen() {
  return (
    <div className="grid items-start gap-6 md:grid-cols-2 2xl:grid-cols-3">
      <div className="ds-inset flex min-w-0 justify-center px-3 py-5 sm:p-5">
        <ComposedEmojiFeedback
          title="How did the launch feel?"
          className="w-full"
          faces={[
            ["🥶", "Cold"],
            ["😕", "Meh"],
            ["🙂", "Fine"],
            ["😀", "Good"],
            ["🔥", "On fire"],
          ].map(([glyph, label], index) => (
            <FeedbackChoice key={label} value={index + 1} label={label!}>
              {glyph}
            </FeedbackChoice>
          ))}
        />
      </div>
      <div className="ds-inset flex min-w-0 justify-center px-3 py-5 sm:p-5">
        <ComposedEmojiFeedback
          picker="stars"
          title="Rate this recipe"
          className="w-full"
          faces={[1, 2, 3, 4, 5].map((value) => (
            <FeedbackChoice
              key={value}
              value={value}
              label={value === 1 ? "1 heart" : `${value} hearts`}
            >
              <Heart aria-hidden="true" />
            </FeedbackChoice>
          ))}
        />
      </div>
      <div className="ds-inset flex min-w-0 justify-center px-3 py-5 sm:p-5">
        <ComposedEmojiFeedback
          picker="thumbs"
          title="Was the demo useful?"
          className="w-full"
          faces={
            <>
              <FeedbackChoice value={1} label="Useful">
                <Flame aria-hidden="true" />
              </FeedbackChoice>
              <FeedbackChoice value={2} label="Not useful">
                <Snowflake aria-hidden="true" />
              </FeedbackChoice>
            </>
          }
        />
      </div>
    </div>
  );
}

export function WidgetSpecimens() {
  const [size, setSize] = useState<WidgetSize>("default");
  const [followUp, setFollowUp] = useState<WidgetFollowUp>("negative");
  return (
    <>
      <SystemSection
        id="families"
        title="One structure. Four ways to listen."
        description="Try each family with your choice of size and comment field. All interactions on this page stay in your browser; no feedback is sent."
      >
        <div className="flex flex-wrap items-end gap-5 border-b border-border pb-6">
          <div className="space-y-2">
            <Label htmlFor="widget-size">Size</Label>
            <Select
              value={size}
              onValueChange={(value) => setSize(value as WidgetSize)}
            >
              <SelectTrigger id="widget-size" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(
                  [
                    ["sm", "Small"],
                    ["default", "Default"],
                    ["md", "Medium"],
                    ["lg", "Large"],
                  ] as const
                ).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="widget-follow-up">Ask for a comment</Label>
            <Select
              value={followUp}
              onValueChange={(value) => {
                if (
                  value === "negative" ||
                  value === "always" ||
                  value === "never"
                )
                  setFollowUp(value);
              }}
            >
              <SelectTrigger id="widget-follow-up" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="negative">After a negative pick</SelectItem>
                <SelectItem value="always">After every pick</SelectItem>
                <SelectItem value="never">Never</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Tabs defaultValue="emoji-feedback">
          <TabsList>
            {cardWidgets.map((widget) => (
              <TabsTrigger key={widget.slug} value={widget.slug}>
                {widget.tabLabel}
              </TabsTrigger>
            ))}
          </TabsList>
          {cardWidgets.map((widget) => (
            <TabsContent key={widget.slug} value={widget.slug} className="pt-6">
              <WidgetDemo widget={widget} options={{ size, followUp }} />
              <Button asChild variant="link" className="mt-6 px-0">
                <Link href={`/components/${widget.slug}`}>
                  Use {widget.name}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </TabsContent>
          ))}
        </Tabs>
        <UsageNote>
          The component inherits the host app’s fonts, palette, and radius.
          Faces stay grayscale until hovered or chosen; native emoji follow the
          operating system, and Lucide icons give a consistent silhouette.
        </UsageNote>
      </SystemSection>
      <SystemSection
        id="layouts"
        title="Two layouts. The same parts."
        description="Use the stacked card where feedback is the subject, and the inline bar where it should stay out of the way. Both share the rating, comment, footer, and states."
      >
        <LayoutSpecimen />
      </SystemSection>
      <SystemSection
        id="glyphs"
        title="Bring your own glyphs."
        description="Swap the faces, the star, or the thumbs for any emoji, icon, or image. The scale stays fixed (five faces, five stars, two thumbs), so saved values and analytics keep working."
      >
        <GlyphSpecimen />
        <UsageNote>
          Give each glyph a label with{" "}
          <code className="ds-code">{"{ glyph, label }"}</code> so screen
          readers hear “On fire (5 of 5)” instead of “Rating 5 of 5”. A list of
          the wrong length falls back to the built-in set and warns in the
          console.
        </UsageNote>
      </SystemSection>
      <SystemSection
        id="states"
        title="Design the whole conversation."
        description="A dependable component needs more than an attractive idle state. Try selection, pending, error, retry, and confirmation in this local scenario."
      >
        <SubmissionSpecimen />
      </SystemSection>
      <SystemSection
        id="anatomy"
        title="A composition you can keep building on."
        description="Each part has one job and a predictable place. The same anatomy carries through all four families."
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="space-y-5">
            {[
              [
                "Header",
                "One 16 px question, followed by optional supporting text.",
              ],
              [
                "Response well",
                "A recessed group holding the rating tiles and, after a choice, the comment.",
              ],
              [
                "Rating",
                "Evenly spaced 44 px tiles; glyphs stay grayscale until hovered or chosen.",
              ],
              [
                "Comment",
                "An optional field named by a hidden label, with a placeholder hint.",
              ],
              [
                "Footer",
                "Cancel and Send, nearby errors, then a confirmation of the same height.",
              ],
            ].map(([title, description]) => (
              <div key={title} className="border-l border-border pl-4">
                <h3 className="ds-heading">{title}</h3>
                <p className="mt-1 ds-body-sm text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>
          <div className="ds-inset space-y-4 p-5">
            <p className="ds-eyebrow text-muted-foreground">
              The default recipe
            </p>
            <pre
              className="ds-code overflow-x-auto"
              tabIndex={0}
              aria-label="Component usage example"
            >
              <code>{`<Feedback onSubmit={saveFeedback}>\n  <FeedbackTitle>How was your experience?</FeedbackTitle>\n  <FeedbackFaces />\n  <FeedbackNote />\n  <FeedbackFooter>\n    <FeedbackCancel />\n    <FeedbackSend />\n  </FeedbackFooter>\n  <FeedbackThanks />\n</Feedback>`}</code>
            </pre>
            <p className="ds-body-sm text-muted-foreground">
              Use the wrappers for a quick start, or compose the header,
              response well, rating, input, and footer around your own content.
              Keep the shared recipes so spacing and states remain consistent.
            </p>
            <Link
              href="/components/getting-started"
              className="ds-label inline-flex min-h-11 items-center gap-2 rounded-sm underline underline-offset-4 focus-visible:ds-focus"
            >
              Read the integration guide{" "}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </SystemSection>
    </>
  );
}
