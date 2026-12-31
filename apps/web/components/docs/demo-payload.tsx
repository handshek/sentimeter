import { useState, type ReactNode } from "react";

// A short wait lets the preview show its sending state.
export const pretendToSave = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 700));

export function DemoPayload({ payload }: { payload: object }) {
  return (
    <details className="w-full min-w-0 border-t bg-background px-4 text-left">
      <summary className="ds-caption focus-visible:ds-focus min-h-11 cursor-pointer py-3 text-muted-foreground hover:text-foreground">
        View payload
      </summary>
      <pre
        tabIndex={0}
        aria-label="Submitted JSON"
        className="ds-code ds-inset focus-visible:ds-focus mb-4 max-h-48 overflow-auto p-3 whitespace-pre-wrap wrap-anywhere"
      >
        <code>{JSON.stringify(payload, null, 2)}</code>
      </pre>
    </details>
  );
}

export function DemoForm({
  field,
  empty,
  onSaved,
  children,
}: {
  field: string;
  empty: string;
  onSaved?: (payload: object) => void;
  children: ReactNode;
}) {
  const [saved, setSaved] = useState<string>();
  return (
    <form
      className="grid w-full max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const value = fields[field];
        setSaved(value ? `${field} = "${value}"` : empty);
        onSaved?.(fields);
      }}
    >
      {children}
      <p
        role="status"
        className="ds-caption min-h-4 font-mono text-muted-foreground"
      >
        {saved && `FormData: ${saved}`}
      </p>
    </form>
  );
}
