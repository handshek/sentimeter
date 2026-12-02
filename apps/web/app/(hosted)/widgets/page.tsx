import * as React from "react";
import { redirect } from "next/navigation";
import { hostedMode } from "@/lib/hosted-config";
import { isCardWidget, widgetDocs } from "@/lib/widget-catalog";
import { WidgetsPlaygroundClient } from "./_components/widgets-playground-client";

export default function WidgetsPlaygroundPage() {
  if (hostedMode() !== "live") redirect("/components");

  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground">
          <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
            Loading Widgets…
          </div>
        </div>
      }
    >
      <WidgetsPlaygroundClient
        installMetadata={widgetDocs
          .filter(isCardWidget)
          .map((widget) => widget.installMetadata)}
      />
    </React.Suspense>
  );
}
