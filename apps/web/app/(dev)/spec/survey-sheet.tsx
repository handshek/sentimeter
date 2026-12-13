"use client";

import * as React from "react";
import { CopyIcon, GiftIcon } from "lucide-react";
import {
  FeedbackChoice,
  FeedbackChoices,
  FeedbackFaces,
  FeedbackNote,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackTitle,
  FeedbackDescription,
} from "@workspace/widgets/feedback";
import {
  Survey,
  SurveyFooter,
  SurveyStep,
  SurveyThanks,
} from "@workspace/widgets/survey";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";

const WIDTHS = ["natural", "288"] as const;

type Specimen = {
  name: string;
  /** The step reached by pressing Next, counted from 0. */
  at: number;
  /** Whether the reached step already has a pick. */
  picked: boolean;
  /** Presses Finish (or Skip) once the last step is reached. */
  finish?: "finish" | "skip";
  submit?: () => Promise<void>;
  reward?: boolean;
};

const neverSettles = () => new Promise<void>(() => {});

const SPECIMENS: Specimen[] = [
  { name: "step 1 · Next waits", at: 0, picked: false },
  { name: "step 2 · picked, Back", at: 1, picked: true },
  { name: "step 3 · thumbs", at: 2, picked: false },
  { name: "step 4 · optional, Skip", at: 3, picked: false },
  { name: "step 4 · Finish ready", at: 3, picked: true },
  {
    name: "sending",
    at: 3,
    picked: true,
    finish: "finish",
    submit: neverSettles,
  },
  {
    name: "error",
    at: 3,
    picked: true,
    finish: "finish",
    submit: async () => {
      throw new Error("Couldn’t send.");
    },
  },
  { name: "thanks", at: 3, picked: true, finish: "finish" },
  {
    name: "thanks · reward",
    at: 3,
    picked: false,
    finish: "skip",
    reward: true,
  },
];

// A reward is a block a host composes inside SurveyThanks, not a widget part.
function Reward() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 pt-3 text-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-foreground/5 text-foreground [&_svg]:size-4.5">
          <GiftIcon aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm leading-5 font-medium">Thanks for answering</p>
          <p className="text-[0.8125rem] leading-[1.125rem] text-pretty text-muted-foreground">
            Here’s 20% off your next month. The code works until Jan 31.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-input bg-muted/40 py-1 ps-3 pe-1">
        <span className="font-mono text-[0.8125rem] font-medium tracking-wide">
          THANKS20
        </span>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <CopyIcon aria-hidden="true" />
          Copy
        </Button>
      </div>
      <Button className="w-full">Claim 20% off</Button>
    </div>
  );
}

function Steps({
  picks = [],
  onSubmit,
  reward,
}: {
  /** Which steps start with a pick. */
  picks?: boolean[];
  onSubmit?: () => Promise<void>;
  reward?: boolean;
}) {
  return (
    <Survey onSubmit={onSubmit ?? (async () => {})}>
      <SurveyStep defaultValue={picks[0] ? 4 : null}>
        <FeedbackTitle>How was setting up your first project?</FeedbackTitle>
        <FeedbackFaces />
      </SurveyStep>
      <SurveyStep defaultValue={picks[1] ? 4 : null}>
        <FeedbackTitle>How clear were the docs?</FeedbackTitle>
        <FeedbackDescription>
          Think of the getting-started guide.
        </FeedbackDescription>
        <FeedbackStars />
      </SurveyStep>
      <SurveyStep defaultValue={picks[2] ? 1 : null}>
        <FeedbackTitle>Did the CLI do what you expected?</FeedbackTitle>
        <FeedbackThumbs />
        <FeedbackNote when="negative" placeholder="What surprised you?" />
      </SurveyStep>
      <SurveyStep optional defaultValue={picks[3] ? 2 : null}>
        <FeedbackTitle>Anything else on your mind?</FeedbackTitle>
        <FeedbackChoices>
          {["Bug", "Idea", "Other"].map((word, index) => (
            <FeedbackChoice key={word} value={index + 1} label={word}>
              {word}
            </FeedbackChoice>
          ))}
        </FeedbackChoices>
        <FeedbackNote when="always" placeholder="Optional" />
      </SurveyStep>
      <SurveyFooter />
      {reward ? (
        <SurveyThanks>
          <Reward />
        </SurveyThanks>
      ) : (
        <SurveyThanks />
      )}
    </Survey>
  );
}

// Each specimen is reached the way a person reaches it: by pressing Next on
// picked steps, then Finish or Skip.
function SurveySpecimen({ at, picked, finish, submit, reward }: Specimen) {
  const ref = React.useRef<HTMLDivElement>(null);
  const picks = [0, 1, 2, 3].map(
    (step) => step < at || (step === at && picked),
  );
  React.useEffect(() => {
    const presses = [
      ...Array.from({ length: at }, () => '[data-slot="survey-next"]'),
      ...(finish === "finish"
        ? ['[data-slot="survey-next"]']
        : finish === "skip"
          ? ['[data-slot="survey-skip"]']
          : []),
    ];
    const timers = presses.map((selector, index) =>
      window.setTimeout(
        () => ref.current?.querySelector<HTMLButtonElement>(selector)?.click(),
        (index + 1) * 60,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [at, finish]);

  return (
    <div ref={ref} className="flex min-w-0">
      <Steps picks={picks} onSubmit={submit} reward={reward} />
    </div>
  );
}

export function SurveySheet() {
  return (
    <section className="grid gap-4" data-spec-section="survey">
      <h2 className="text-base font-semibold">Survey</h2>
      <div className="grid grid-cols-[5rem_repeat(2,max-content)] items-start gap-x-6 gap-y-4">
        <span />
        {WIDTHS.map((width) => (
          <span key={width} className="text-xs text-muted-foreground">
            {width === "288" ? "288px container" : "Natural width"}
          </span>
        ))}
        <span className="pt-3 text-xs text-muted-foreground">live</span>
        {WIDTHS.map((width) => (
          <div
            key={width}
            data-spec={`survey/live/${width}`}
            className={cn(
              "rounded-lg bg-background p-4",
              width === "288" ? "w-80" : "w-110",
            )}
          >
            <div className={width === "288" ? "w-72" : undefined}>
              <Steps />
            </div>
          </div>
        ))}
        {SPECIMENS.map((specimen) => (
          <React.Fragment key={specimen.name}>
            <span className="pt-3 text-xs text-muted-foreground">
              {specimen.name}
            </span>
            {WIDTHS.map((width) => (
              <div
                key={width}
                data-spec={`survey/${specimen.name}/${width}`}
                className={cn(
                  "rounded-lg bg-background p-4",
                  width === "288" ? "w-80" : "w-110",
                )}
              >
                <div className={width === "288" ? "w-72" : undefined}>
                  <SurveySpecimen {...specimen} />
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}
