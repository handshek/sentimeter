import { REPOSITORY_URL, SITE_URL } from "./widget-catalog";

/** Home-page JSON-LD: the site, and the open-source code it publishes. */
export function homeStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Sentimeter",
        url: SITE_URL,
      },
      {
        "@type": "SoftwareSourceCode",
        name: "Sentimeter",
        description:
          "Feedback components for your shadcn app, installed as source with the shadcn CLI.",
        codeRepositoryUrl: REPOSITORY_URL,
        programmingLanguage: "TypeScript",
        license: "https://opensource.org/license/mit",
        url: SITE_URL,
      },
    ],
  };
}

/** Escape `<` so the JSON cannot close its script tag. */
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
