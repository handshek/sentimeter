import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HostedProviders } from "@/components/providers/hosted-providers";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SignUpLayout({ children }: { children: ReactNode }) {
  return <HostedProviders>{children}</HostedProviders>;
}
