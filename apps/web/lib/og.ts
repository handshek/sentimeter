import type { Metadata } from "next";

export const OG_SIZE = { width: 1200, height: 630 } as const;

export const OG_FALLBACK = {
  title: "Feedback components for your shadcn app",
  description: "So users can tell you the moment something goes wrong.",
} as const;

const TITLE_MAX = 90;
const DESCRIPTION_MAX = 130;

/** Collapse whitespace and cut at a word boundary so a long param never overflows the card. */
export function clampText(value: string | null | undefined, max: number) {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  const trimmed = (space > max * 0.6 ? cut.slice(0, space) : cut).replace(
    /[\s.,;:!?-]+$/,
    "",
  );
  return `${trimmed}…`;
}

/** What the card shows: params when present, the site line when not. */
export function ogCardText(params: {
  title?: string | null;
  description?: string | null;
}) {
  return {
    title: clampText(params.title, TITLE_MAX) || OG_FALLBACK.title,
    description:
      clampText(params.description, DESCRIPTION_MAX) || OG_FALLBACK.description,
  };
}

export type OgCard = { title: string; description: string };

export function ogImageUrl(card: OgCard) {
  const query = new URLSearchParams({
    title: card.title,
    description: card.description,
  });
  return `/og?${query}`;
}

/**
 * Open Graph and Twitter fields for one page. Next replaces a layout's whole
 * `openGraph` object, so siteName and type are repeated here.
 */
export function socialMetadata(page: {
  title: string;
  description: string;
  path: string;
  /** The card's own text; defaults to the page's title and description. */
  card?: OgCard;
}): Pick<Metadata, "openGraph" | "twitter"> {
  const card = page.card ?? {
    title: page.title,
    description: page.description,
  };
  const image = {
    url: ogImageUrl(card),
    ...OG_SIZE,
    alt: card.title,
  };
  return {
    openGraph: {
      type: "website",
      siteName: "Sentimeter",
      title: page.title,
      description: page.description,
      url: page.path,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [image.url],
    },
  };
}
