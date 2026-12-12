import Link from "next/link";
import type { BlogPost } from "@/lib/content/blog-types";
import type { SiteLink } from "@/lib/content/related";

/**
 * "Keep reading" block: guides (title and summary) and neighbouring pages.
 * Renders nothing when there is nothing to link.
 */
export function RelatedLinks({
  guides = [],
  links = [],
  guidesTitle = "Related guides",
  linksTitle = "Related pages",
  className = "mt-12",
}: {
  guides?: BlogPost[];
  links?: SiteLink[];
  guidesTitle?: string;
  linksTitle?: string;
  className?: string;
}) {
  if (guides.length === 0 && links.length === 0) return null;
  return (
    <div className={className}>
      {guides.length > 0 && (
        <nav aria-label={guidesTitle}>
          <h2 className="font-display text-2xl font-semibold tracking-tightest text-ink">{guidesTitle}</h2>
          <ul className="mt-4 divide-y divide-sand-200 border-t border-sand-200">
            {guides.map((g) => (
              <li key={g.slug} className="py-4">
                <Link href={`/blog/${g.slug}`} className="font-medium text-ink hover:text-brand-700 hover:underline">{g.title}</Link>
                <p className="mt-1 text-sm text-ink-soft">{g.description}</p>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {links.length > 0 && (
        <nav aria-label={linksTitle} className={guides.length > 0 ? "mt-8" : ""}>
          <h2 className="font-display text-xl font-semibold tracking-tightest text-ink">{linksTitle}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-block rounded-full border border-sand-200 bg-white px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
