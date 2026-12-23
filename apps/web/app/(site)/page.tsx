import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { hostedMode } from "@/lib/hosted-config";
import { homeStructuredData, jsonLd } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: {
    absolute: "Sentimeter: feedback components for your shadcn app",
  },
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(homeStructuredData()) }}
      />
      <LandingPage hostedMode={hostedMode()} />
    </>
  );
}
