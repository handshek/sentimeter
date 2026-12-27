import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  FeedbackChoice,
  FeedbackChoices,
  FeedbackFaces,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackStars,
  FeedbackTitle,
} from "./feedback";
import {
  Survey,
  SurveyFooter,
  SurveyIntro,
  SurveyStep,
  SurveyThanks,
  type SurveyAnswer,
  type SurveyProps,
} from "./survey";

afterEach(cleanup);

function Steps({
  note,
  thanks,
  intro,
  ...props
}: Omit<SurveyProps, "children"> & {
  note?: React.ComponentProps<typeof FeedbackNote>;
  thanks?: React.ReactNode;
  intro?: React.ReactNode;
}) {
  return (
    <Survey {...props}>
      {intro}
      <SurveyStep>
        <FeedbackTitle>How was setup?</FeedbackTitle>
        <FeedbackFaces />
      </SurveyStep>
      <SurveyStep optional>
        <FeedbackTitle>Rate the docs</FeedbackTitle>
        <FeedbackStars />
      </SurveyStep>
      <SurveyStep>
        <FeedbackTitle>Anything else?</FeedbackTitle>
        <FeedbackChoices>
          <FeedbackChoice value={1} label="Bug">
            Bug
          </FeedbackChoice>
          <FeedbackChoice value={2} label="Idea">
            Idea
          </FeedbackChoice>
        </FeedbackChoices>
        <FeedbackNote when="always" placeholder="Optional" {...note} />
      </SurveyStep>
      <SurveyFooter />
      <SurveyThanks>{thanks}</SurveyThanks>
    </Survey>
  );
}

const radio = (name: string) => screen.getByRole("radio", { name });
const answer = (
  value: number,
  label: string,
  tone: "negative" | "neutral" | "positive",
  note = "",
) => ({ value, label, tone, choices: [{ value, label, tone }], note });
const step = (name: string) => screen.getByRole("group", { name });
const next = () =>
  screen.getByRole("button", { name: /^(Next|Finish)/ }) as HTMLButtonElement;
const activeLabel = () =>
  document.querySelector('[data-slot="survey-next"] > [data-active="true"]')
    ?.textContent;

async function press(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

// A sent survey waits for its line to fill before it thanks.
async function pressAndSend(name: RegExp) {
  await press(name);
  await act(() => new Promise((done) => setTimeout(done, 400)));
}

test("Next waits for a pick on a step with no Back", () => {
  render(<Steps />);

  assert.ok(step("How was setup?"));
  assert.equal(screen.queryByRole("group", { name: "Rate the docs" }), null);
  assert.equal(
    screen.getByText("1 of 3").closest("[data-slot=survey-count]")?.tagName,
    "SPAN",
  );
  assert.equal(screen.queryByRole("button", { name: /Back/ }), null);
  assert.equal(next().disabled, true);

  fireEvent.click(radio("Good"));
  assert.equal(next().disabled, false);
});

test("Back returns to the earlier step with its answer kept", async () => {
  render(<Steps />);
  fireEvent.click(radio("Good"));
  await press(/^Next/);

  assert.equal(document.activeElement, step("Rate the docs"));
  assert.equal(screen.getByText("2 of 3").closest("span")?.tagName, "SPAN");

  await press(/Back/);
  assert.equal(document.activeElement, step("How was setup?"));
  assert.equal((radio("Good") as HTMLInputElement).checked, true);
  assert.equal(next().disabled, false);
});

test("Next moves on from an optional step with nothing picked", async () => {
  const steps: [SurveyAnswer, number][] = [];
  render(
    <Steps onStep={(answer, index) => void steps.push([answer, index])} />,
  );
  assert.equal(next().disabled, true, "a required step waits for a pick");

  fireEvent.click(radio("Bad"));
  await press(/^Next/);
  assert.equal(screen.queryByRole("button", { name: /Skip/ }), null);
  assert.equal(next().disabled, false);
  await press(/^Next/);

  assert.deepEqual(steps[1], [null, 1]);
  assert.ok(step("Anything else?"));
});

test("onStep reports each answer and Finish sends them all together", async () => {
  const steps: [SurveyAnswer, number][] = [];
  const sent: SurveyAnswer[][] = [];
  render(
    <Steps
      onStep={(answer, index) => void steps.push([answer, index])}
      onSubmit={(answers) => void sent.push(answers)}
    />,
  );

  fireEvent.click(radio("Good"));
  await press(/^Next/);
  assert.deepEqual(steps, [[answer(4, "Good", "positive"), 0]]);
  assert.equal(sent.length, 0, "leaving halfway sends nothing");

  fireEvent.click(radio("4 stars"));
  await press(/^Next/);
  fireEvent.click(radio("Idea"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "  Dark mode " },
  });
  assert.equal(activeLabel(), "Finish");
  await pressAndSend(/^Finish/);

  const answers = [
    answer(4, "Good", "positive"),
    answer(4, "4 stars", "positive"),
    answer(2, "Idea", "neutral", "Dark mode"),
  ];
  assert.deepEqual(sent, [answers]);
  assert.deepEqual(
    steps.map(([, index]) => index),
    [0, 1, 2],
  );
  const thanks = screen.getByRole("status");
  assert.equal(thanks.textContent, "Thanks for the feedback!");
  assert.equal(document.activeElement, thanks);
  assert.equal(screen.queryByRole("group"), null);
});

test("a required note keeps Next disabled until there is text", async () => {
  render(<Steps note={{ required: true }} />);
  fireEvent.click(radio("Good"));
  await press(/^Next/);
  await press(/^Next/);
  fireEvent.click(radio("Bug"));
  assert.equal(next().disabled, true);

  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Slow" } });
  assert.equal(next().disabled, false);
});

test("a failed Finish shows the error and Retry sends the same answers", async () => {
  const sent: SurveyAnswer[][] = [];
  render(
    <Steps
      onSubmit={(answers) => {
        sent.push(answers);
        if (sent.length === 1) return Promise.reject(new Error("503"));
      }}
    />,
  );
  fireEvent.click(radio("Okay"));
  await press(/^Next/);
  await press(/^Next/);
  fireEvent.click(radio("Bug"));
  await press(/^Finish/);

  assert.equal(screen.getByRole("alert").textContent, "Couldn’t send.");
  assert.equal(activeLabel(), "Retry");

  await pressAndSend(/Retry/);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[1], sent[0]);
  assert.equal(sent[1]?.[1], null);
  assert.equal(screen.queryByRole("alert"), null);
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!",
  );
});

test("the survey's thank-you never eases out of its hidden live region", async () => {
  render(<Steps />);
  fireEvent.click(radio("Great"));
  await press(/^Next/);
  await press(/^Next/);
  fireEvent.click(radio("Idea"));
  await pressAndSend(/^Finish/);
  const classes = screen.getByRole("status").className.split(" ");
  assert.ok(classes.includes("transition-none"));
});

test("SurveyThanks shows the host's own content after Finish", async () => {
  render(
    <Steps
      thanks={
        <>
          <p>Here’s 20% off</p>
          <button type="button">Copy code</button>
        </>
      }
    />,
  );
  assert.equal(screen.queryByRole("button", { name: "Copy code" }), null);

  fireEvent.click(radio("Great"));
  await press(/^Next/);
  await press(/^Next/);
  fireEvent.click(radio("Idea"));
  await pressAndSend(/^Finish/);

  assert.ok(screen.getByRole("button", { name: "Copy code" }));
  assert.equal(
    screen.getByRole("status").textContent,
    "Here’s 20% offCopy code",
  );
});

test("a step with several reasons ticked sends every pick", async () => {
  const sent: SurveyAnswer[][] = [];
  render(
    <Survey onSubmit={(answers) => void sent.push(answers)}>
      <SurveyStep>
        <FeedbackTitle>What should we build next?</FeedbackTitle>
        <FeedbackOptions multiple>
          <FeedbackOption value="workspaces">Team workspaces</FeedbackOption>
          <FeedbackOption value="csv">CSV export</FeedbackOption>
        </FeedbackOptions>
      </SurveyStep>
      <SurveyFooter />
      <SurveyThanks />
    </Survey>,
  );

  fireEvent.click(screen.getByRole("checkbox", { name: "CSV export" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Team workspaces" }));
  await press(/^Finish/);

  assert.deepEqual(
    sent[0]?.[0]?.choices.map((choice) => choice.value),
    ["csv", "workspaces"],
  );
});

test("a one-step survey shows no step count", () => {
  render(
    <Survey>
      <SurveyStep>
        <FeedbackTitle>Why are you leaving?</FeedbackTitle>
        <FeedbackFaces />
      </SurveyStep>
      <SurveyFooter />
    </Survey>,
  );

  assert.equal(screen.queryByText("1 of 1"), null);
  assert.ok(screen.getByRole("button", { name: /Finish/ }));
});

test("hydrating a note step under StrictMode and Activity settles", async () => {
  // Next 16 dev with Cache Components hydrates the page like this; a step whose
  // note opens once registered used to re-report forever there.
  const tree = (
    <React.StrictMode>
      <React.Activity mode="visible">
        <Steps />
      </React.Activity>
    </React.StrictMode>
  );
  const host = document.createElement("div");
  document.body.append(host);
  host.innerHTML = renderToString(tree);
  const failures: unknown[] = [];
  const report = (error: unknown) => void failures.push(error);

  await act(async () => {
    hydrateRoot(host, tree, {
      onUncaughtError: report,
      onCaughtError: report,
      onRecoverableError: report,
    });
  });
  await act(async () => {
    fireEvent.click(radio("Good"));
  });

  assert.deepEqual(failures, []);
  assert.equal(next().disabled, false);
  host.remove();
});

test("the step count is isolated, so it keeps its order in a right-to-left page", () => {
  render(
    <div dir="rtl">
      <Steps />
    </div>,
  );
  assert.equal(
    document.querySelector("[data-slot=survey-count] > bdi")?.textContent,
    "1 of 3",
  );
});

const progress = () =>
  document.querySelector<HTMLElement>(
    '[data-slot="survey-progress"] > div > div',
  )?.style.transform;

test("the progress line counts answered steps, so the first starts empty", async () => {
  render(<Steps />);
  assert.equal(progress(), "scaleX(0)");
  fireEvent.click(radio("Good"));
  await press(/^Next/);
  assert.equal(progress(), `scaleX(${1 / 3})`);
});

test("SurveyIntro opens the survey with no line or count, and Start shows the first step", async () => {
  render(
    <Steps
      intro={
        <SurveyIntro>
          <FeedbackTitle>Got two minutes?</FeedbackTitle>
        </SurveyIntro>
      }
    />,
  );
  assert.ok(screen.getByText("Got two minutes?"));
  assert.equal(screen.queryByRole("group", { name: "How was setup?" }), null);
  assert.equal(screen.queryByText(/of 3/), null);
  assert.equal(progress(), undefined);
  await press(/^Start$/);
  assert.equal(screen.queryByText("Got two minutes?"), null);
  assert.equal(document.activeElement, step("How was setup?"));
  assert.ok(screen.getByText("1 of 3"));
  assert.equal(progress(), "scaleX(0)");
});

test("Not now hides the survey and calls onDismiss", async () => {
  let dismissed = 0;
  render(
    <Steps
      onDismiss={() => dismissed++}
      intro={
        <SurveyIntro>
          <FeedbackTitle>Got two minutes?</FeedbackTitle>
        </SurveyIntro>
      }
    />,
  );
  await press(/^Not now$/);
  assert.equal(dismissed, 1);
  assert.equal(document.querySelector('[data-slot="survey"]'), null);
});

test("Finish fills the line before the thank-you replaces it", async () => {
  render(<Steps />);
  const fill = () =>
    (
      document.querySelector(
        '[data-slot="survey-progress"] div div',
      ) as HTMLElement
    ).style.transform;
  fireEvent.click(radio("Good"));
  await press(/^Next/);
  fireEvent.click(radio("4 stars"));
  await press(/^Next/);
  fireEvent.click(radio("Idea"));
  assert.equal(fill(), "scaleX(0.6666666666666666)");
  await press(/^Finish/);
  assert.equal(fill(), "scaleX(1)");
  assert.equal(screen.queryByText("Thanks for the feedback!"), null);
  await act(() => new Promise((done) => setTimeout(done, 400)));
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!",
  );
});
