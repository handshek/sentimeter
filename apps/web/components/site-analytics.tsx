"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";

export function SiteAnalytics() {
  const path = usePathname();
  // A demo iframe is part of its parent page, not a second visit.
  if (path.startsWith("/block-frame/") || path.startsWith("/widget-frame/")) {
    return null;
  }
  return <Analytics />;
}
