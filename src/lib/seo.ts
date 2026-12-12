import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/utils";

export const SITE = {
  name: "Feedlark",
  tagline: "Free customer feedback boards, public roadmap & changelog",
  description:
    "Feedlark is the free, modern Canny alternative: feedback boards, a public roadmap and a changelog. Unlimited end-users, posts and votes, no growth tax.",
};

/** Characters a results page reliably shows before it cuts a title or snippet. */
export const TITLE_BUDGET = 60;
export const DESCRIPTION_BUDGET = 160;
/** The root layout's title template is `%s · Feedlark`. */
const BRAND_SUFFIX = ` · ${SITE.name}`;

/**
 * Pick a title from candidates, most specific first. The first that fits 60
 * characters with the brand suffix keeps the template; otherwise the first that
 * fits on its own is used without the brand; otherwise the last is returned as
 * written. `plain` is the text the title will show, for social cards.
 */
export function resolveTitle(candidates: string | string[]): { title: Metadata["title"]; plain: string } {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  for (const t of list) if (t.length + BRAND_SUFFIX.length <= TITLE_BUDGET) return { title: t, plain: `${t}${BRAND_SUFFIX}` };
  for (const t of list) if (t.length <= TITLE_BUDGET) return { title: { absolute: t }, plain: t };
  const last = list[list.length - 1];
  return { title: { absolute: last }, plain: last };
}

/** First snippet that fits 160 characters; if none does, the last one cut at a word boundary. */
export function resolveDescription(candidates: string | string[]): string {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const fit = list.find((d) => d.length <= DESCRIPTION_BUDGET);
  if (fit) return fit;
  const last = list[list.length - 1];
  const cut = last.slice(0, DESCRIPTION_BUDGET - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[,;:\s]+$/, "")}...`;
}

export function pageMetadata(opts: {
  /** One title, or candidates most specific first (see resolveTitle). */
  title: string | string[];
  /** One snippet, or candidates most specific first (see resolveDescription). */
  description: string | string[];
  path?: string;
  noIndex?: boolean;
  image?: string;
}): Metadata {
  const url = absoluteUrl(opts.path ?? "/");
  const images = opts.image ? [{ url: opts.image }] : undefined;
  const { title, plain } = resolveTitle(opts.title);
  const description = resolveDescription(opts.description);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: opts.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: plain,
      description,
      url,
      siteName: SITE.name,
      type: "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: plain,
      description,
      images,
    },
  };
}
