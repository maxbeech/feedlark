/** Pure JSON-LD helpers (no JSX) so they're unit-testable. */
import { absoluteUrl } from "@/lib/utils";
import { PRO_PRICE_MONTHLY } from "@/lib/plans";

/** Serialise JSON-LD with `<` escaped to prevent `</script>` breakout (XSS-safe). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * One JSON-LD document per script tag. Several nodes become a single object
 * with one `@context` and an `@graph`, never a bare top-level array. Both are
 * valid JSON-LD, but plenty of readers (browser extensions, crawlers, SEO
 * tools) take `doc["@context"]` straight off whatever they parse, and a bare
 * array threw `undefined is not an object (evaluating 'r["@context"].toLowerCase')`
 * on the home page in Safari (FEEDLARK_WEB-1).
 */
export function jsonLdDocument(data: Record<string, unknown> | Record<string, unknown>[]): Record<string, unknown> {
  if (!Array.isArray(data)) return data;
  if (data.length === 1) return data[0];
  const context = (data.find((node) => typeof node["@context"] === "string")?.["@context"] as string | undefined) ?? "https://schema.org";
  return {
    "@context": context,
    "@graph": data.map((node) => {
      const rest = { ...node };
      delete rest["@context"];
      return rest;
    }),
  };
}

/** FAQ answers carry inline `[label](url)` links for the page; the schema text keeps only the label. */
export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") },
    })),
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Feedlark",
    url: absoluteUrl(),
    logo: absoluteUrl("/icon.svg"),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Feedlark",
    url: absoluteUrl(),
  };
}

/** items are ordered root-first; `path` is site-relative (e.g. "/blog/some-post"). */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function softwareAppJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Feedlark",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Free customer feedback boards, public roadmap and changelog. Unlimited end-users, no per-user growth tax.",
    offers: [
      { "@type": "Offer", price: "0", priceCurrency: "USD", name: "Free" },
      {
        "@type": "Offer",
        name: "Pro (per seat / mo)",
        price: String(PRO_PRICE_MONTHLY),
        priceCurrency: "USD",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(PRO_PRICE_MONTHLY),
          priceCurrency: "USD",
          billingDuration: "P1M",
          referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitText: "admin seat" },
        },
      },
    ],
  };
}
