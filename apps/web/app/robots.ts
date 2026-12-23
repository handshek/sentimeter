import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/widget-catalog";

// /og stays crawlable: link-preview bots fetch it under these rules.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard",
        "/widgets",
        "/sign-in",
        "/sign-up",
        "/widget-frame",
        "/block-frame",
        "/spec",
        "/components/search",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
