import { Fragment } from "react";

/** Renders text with `backticked` spans as <code>. */
export function InlineCode({ text }: { text: string }) {
  return text
    .split("`")
    .map((part, index) =>
      index % 2 ? (
        <code key={index}>{part}</code>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    );
}
