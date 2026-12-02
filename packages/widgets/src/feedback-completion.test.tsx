import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  EmojiFeedback,
  LikeDislike,
  StarRating,
  type WidgetPayload,
} from "./index";

// Any thank-you a rating can finish with.
const THANKS =
  /^(Thanks for the feedback!|Thanks, we'll look into it\.|Glad it worked!)$/;

afterEach(cleanup);

const widgetCases = [
  {
    name: "emoji",
    Widget: EmojiFeedback,
    ratingName: "Delighted (5 of 5)",
    alternateName: "Angry (1 of 5)",
    widgetType: "emoji",
    value: 5,
    alternateValue: 1,
  },
  {
    name: "thumbs",
    Widget: LikeDislike,
    ratingName: "Yes",
    alternateName: "No",
    widgetType: "thumbs",
    value: 1,
    alternateValue: 0,
  },
  {
    name: "stars",
    Widget: StarRating,
    ratingName: "Rate 5 stars",
    alternateName: "Rate 1 star",
    widgetType: "star",
    value: 5,
    alternateValue: 1,
  },
] as const;

for (const {
  name,
  Widget,
  ratingName,
  alternateName,
  widgetType,
  value,
  alternateValue,
} of widgetCases) {
  test(`${name} locks submitted feedback until the widget is reset`, async () => {
    const payloads: WidgetPayload[] = [];
    let resolveSubmit!: () => void;
    const pendingSubmit = new Promise<void>((resolve) => {
      resolveSubmit = resolve;
    });
    const { container, rerender } = render(
      <Widget
        key="original"
        followUp="always"
        submit={(payload) => {
          payloads.push(payload);
          return pendingSubmit;
        }}
      />,
    );
    const controls = Array.from(
      container.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );
    assert.equal(controls.length, widgetType === "thumbs" ? 2 : 5);
    assert.equal(
      controls.every((control) => !control.disabled),
      true,
    );

    const choice = screen.getByRole("button", { name: ratingName });
    act(() => choice.focus());
    fireEvent.click(choice);
    const input = screen.getByRole("textbox", {
      name: "Additional feedback",
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Original feedback" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    assert.equal(input.disabled, true);
    assert.equal(
      controls.every((control) => control.disabled),
      true,
    );

    await act(async () => resolveSubmit());
    assert.match(
      screen.getByRole("status").textContent ?? "",
      /Your note went straight to the team\.$/,
    );
    assert.equal(screen.queryByRole("textbox"), null);
    assert.equal(
      controls.every((control) => control.disabled),
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: alternateName }));
    assert.equal(
      screen
        .getByRole("button", { name: ratingName })
        .getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(input.value, "Original feedback");
    assert.equal(screen.queryByRole("button", { name: "Send" }), null);
    assert.deepEqual(payloads, [
      {
        location: "/",
        widgetType,
        value,
        text: "Original feedback",
      },
    ]);

    rerender(<Widget key="reset" followUp="always" />);
    assert.equal(screen.queryByRole("status"), null);
    assert.equal(screen.queryByRole("textbox"), null);
    const resetControl = screen.getByRole("button", {
      name: alternateName,
    }) as HTMLButtonElement;
    assert.equal(resetControl.disabled, false);
    fireEvent.click(resetControl);
    const resetInput = screen.getByRole("textbox", {
      name: "Additional feedback",
    }) as HTMLTextAreaElement;
    assert.equal(resetInput.disabled, false);
    assert.equal(resetInput.value, "");
    assert.equal(resetControl.getAttribute("aria-pressed"), "true");
  });

  test(`${name} permits corrections after a failed submission`, async () => {
    const payloads: WidgetPayload[] = [];
    const { container } = render(
      <Widget
        followUp="always"
        submit={async (payload) => {
          payloads.push(payload);
          if (payloads.length === 1) throw new Error("offline");
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: ratingName }));
    const input = screen.getByRole("textbox", {
      name: "Additional feedback",
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Original feedback" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByRole("button", { name: "Try again" });
    assert.equal(input.disabled, false);
    assert.equal(
      Array.from(
        container.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
      ).every((control) => !control.disabled),
      true,
    );
    fireEvent.change(input, { target: { value: "Corrected feedback" } });
    fireEvent.click(screen.getByRole("button", { name: alternateName }));
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(THANKS);
    assert.deepEqual(payloads, [
      {
        location: "/",
        widgetType,
        value,
        text: "Original feedback",
      },
      {
        location: "/",
        widgetType,
        value: alternateValue,
        text: "Corrected feedback",
      },
    ]);
    assert.equal(screen.queryByRole("textbox"), null);
  });
}

test(`stars retain the submitted fill while locked despite hover or focus previews`, async () => {
  let resolveSubmit!: () => void;
  const pendingSubmit = new Promise<void>((resolve) => {
    resolveSubmit = resolve;
  });
  const { container } = render(
    <StarRating followUp="always" submit={() => pendingSubmit} />,
  );
  const filledStars = () =>
    container.querySelectorAll('[data-slot="feedback-glyph"].grayscale-0')
      .length;
  const firstStar = screen.getByRole("button", { name: "Rate 1 star" });
  const fifthStar = screen.getByRole("button", { name: "Rate 5 stars" });
  fireEvent.click(fifthStar);
  assert.equal(filledStars(), 5);
  fireEvent.mouseEnter(firstStar);
  assert.equal(filledStars(), 1);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  assert.equal(filledStars(), 5);
  await act(async () => resolveSubmit());
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!Glad it went well.",
  );
  assert.equal(filledStars(), 5);
  fireEvent.mouseLeave(firstStar);
  fireEvent.mouseEnter(firstStar);
  fireEvent.focus(firstStar);
  fireEvent.click(firstStar);
  assert.equal(filledStars(), 5);
  assert.equal(fifthStar.getAttribute("aria-pressed"), "true");
});
