import { HeaderSection } from "./header-section";
import { FooterSection } from "./footer-section";
import { HeroSection } from "./hero-section";
import { WhySection } from "./why-section";
import { LandingDirectory } from "./landing-directory";
import { ClosingSection } from "./closing-section";
import { WaitlistSection } from "./waitlist-section";
import type { HostedMode } from "@/lib/hosted-config";

export function LandingPage({ hostedMode }: { hostedMode: HostedMode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only fixed top-4 left-4 z-60 rounded-md bg-background p-3 focus:not-sr-only focus-visible:outline-2 focus-visible:outline-ring"
      >
        Skip to content
      </a>
      <HeaderSection />
      <main id="main" className="flex-1 [&_section[id]]:scroll-mt-24">
        <HeroSection />
        <WhySection />
        <div className="ds-container">
          <LandingDirectory />
          {hostedMode === "waitlist" && (
            <div className="mt-24">
              <WaitlistSection />
            </div>
          )}
          <div className="mt-24 mb-24 sm:mt-28 sm:mb-28">
            <ClosingSection />
          </div>
        </div>
      </main>
      <FooterSection hostedMode={hostedMode} />
    </div>
  );
}
