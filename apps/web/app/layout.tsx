import type { Metadata } from "next";
import { SiteAnalytics } from "@/components/site-analytics";
import { geistSans, geistMono } from "@/lib/fonts";
import "@workspace/ui/globals.css";
import { ToasterProvider } from "@/components/providers/toaster-provider";
import { NavigationGuardProvider } from "nextjs-nav-guard";
import { SITE_URL } from "@/lib/widget-catalog";
import { socialMetadata } from "@/lib/og";
import { ThemeProvider } from "@/components/theme-provider";

const SITE_TITLE = "Sentimeter: feedback components for your shadcn app";
const SITE_DESCRIPTION =
  "Feedback components for your shadcn app, so users can tell you the moment something goes wrong. Open source: install the source with the shadcn CLI and save answers to your own backend.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | Sentimeter",
  },
  description: SITE_DESCRIPTION,
  ...socialMetadata({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
    card: {
      title: "Feedback components for your shadcn app",
      description: "So users can tell you the moment something goes wrong.",
    },
  }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {/* Mount before auth/data gates so history is guarded before Next handles it. */}
        <NavigationGuardProvider>
          <ThemeProvider>
            {children}
            <ToasterProvider />
          </ThemeProvider>
        </NavigationGuardProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
