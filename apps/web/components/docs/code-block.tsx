"use client";

import { useEffect, useState } from "react";
import { cn } from "@workspace/ui/lib/utils";
import { ComingSoonLock } from "./coming-soon-lock";
import { CopyButton } from "./copy-button";
import "./code-block.css";

export function CodeBlock({
  code,
  label = "Example",
  lang = "tsx",
  locked = false,
}: {
  code: string;
  label?: string;
  lang?: string;
  /** Blurs placeholder code under a Coming soon badge and disables copy. */
  locked?: boolean;
}) {
  const [highlighted, setHighlighted] = useState<{
    code: string;
    html: string;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    import("shiki")
      .then(({ codeToHtml }) =>
        codeToHtml(code, {
          lang,
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
        }),
      )
      .then((html) => {
        if (!cancelled) setHighlighted({ code, html });
      })
      .catch(() => {
        /* Keep the readable plain-text fallback. */
      });
    return () => {
      cancelled = true;
    };
  }, [code, lang]);
  return (
    <div className="docs-code ds-inset w-full min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
        <p className="ds-label">{label}</p>
        <div inert={locked} className={cn(locked && "opacity-60")}>
          <CopyButton key={code} text={code} />
        </div>
      </div>
      {locked ? (
        <ComingSoonLock label={label}>
          <pre className="max-w-full overflow-x-auto p-5 ds-code">
            <code>{code}</code>
          </pre>
        </ComingSoonLock>
      ) : highlighted?.code === code ? (
        <div
          tabIndex={0}
          aria-label={`${label} code`}
          translate="no"
          className="max-w-full overflow-x-auto p-5 ds-code focus-visible:outline-2 focus-visible:outline-ring [&_pre]:bg-transparent!"
          dangerouslySetInnerHTML={{ __html: highlighted.html }}
        />
      ) : (
        <pre
          tabIndex={0}
          aria-label={`${label} code`}
          translate="no"
          className="max-w-full overflow-x-auto p-5 ds-code focus-visible:outline-2 focus-visible:outline-ring"
        >
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}
