import type { Metadata } from "next";
import type { ReactNode } from "react";
import { hostedMode } from "@/lib/hosted-config";
import { HostedProviders } from "@/components/providers/hosted-providers";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function WidgetsLayout({ children }: { children: ReactNode }) {
  // Legacy /widgets/:slug links must still redirect when hosted setup is absent.
  return hostedMode() === "live" ? (
    <HostedProviders withConvex>{children}</HostedProviders>
  ) : (
    children
  );
}
