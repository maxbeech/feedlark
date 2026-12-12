import { PUBLIC_DEMO_PATHS } from "@/lib/utils";

/**
 * Internal-link graph between the guides, the alternatives pages and the
 * use-case pages. Guides already pick neighbours by shared terms
 * (blog-related.ts); this adds the links that terms cannot find: guide to
 * alternatives page, alternatives page to guides, use case to guides, and the
 * demo pages that show the product doing the thing the guide describes.
 */
export interface SiteLink {
  href: string;
  label: string;
}

/** Guides that each competitor's alternatives page should point at, best first. */
export const COMPETITOR_GUIDES: Record<string, string[]> = {
  canny: ["best-canny-alternatives", "canny-pricing-explained", "canny-io-pricing-breakdown-2026", "best-customer-feedback-tools"],
  featurebase: ["featurebase-alternatives", "feature-voting-software-guide", "best-customer-feedback-tools", "customer-feedback-tools-guide"],
  productboard: ["productboard-alternatives", "productboard-free-alternative", "roadmap-software-free-buyers-guide", "best-roadmapping-tools"],
  nolt: ["nolt-alternatives", "feature-voting-software-guide", "product-feedback-board-guide", "best-customer-feedback-tools"],
  frill: ["feature-voting-software-guide", "best-customer-feedback-tools", "product-feedback-board-guide", "customer-feedback-tools-guide"],
};

/** Guides that each use-case page should point at, best first. */
export const USE_CASE_GUIDES: Record<string, string[]> = {
  saas: ["saas-feedback-management-guide", "customer-feedback-management-software", "saas-customer-feedback-benchmarks-2026", "customer-feedback-app-case-study"],
  "indie-hackers": ["get-free-indie-hackers-comments", "free-roadmap-creator-tools", "open-source-roadmap-tools-compared", "how-to-build-public-roadmap"],
  startups: ["how-to-create-a-product-roadmap", "feature-request-prioritization-framework", "best-customer-feedback-tools", "product-idea-management-guide"],
  "mobile-apps": ["in-app-user-feedback-guide", "beta-tester-feedback-guide", "feedback-widget-guide", "release-notes-for-customers-guide"],
  agencies: ["client-feedback-tools-for-agencies", "customer-feedback-portal-guide", "no-login-feedback-guide", "feedback-widget-guide"],
};

/** Posts by topic. A post can sit in more than one. */
export const TOPICS: Record<string, { posts: string[]; links: SiteLink[] }> = {
  roadmap: {
    posts: [
      "product-roadmap-software-guide", "why-product-roadmaps-fail", "how-to-build-public-roadmap", "visual-roadmap",
      "how-to-create-a-product-roadmap", "roadmap-software-free-buyers-guide", "roadmunk-free-alternative", "best-roadmapping-tools",
      "roadmap-project-management-guide", "product-development-roadmap-explained", "feature-roadmap-guide", "roadmap-planning-software-guide",
      "online-roadmap-tools-compared", "free-roadmap-creator-tools", "open-source-roadmap-tools-compared", "product-roadmap-trends-2026",
      "what-is-a-product-roadmap", "product-roadmap-examples", "product-roadmap-tool-guide", "productboard-alternatives", "productboard-free-alternative",
    ],
    links: [
      { href: PUBLIC_DEMO_PATHS.roadmap, label: "See Feedlark's own public roadmap" },
      { href: "/alternatives/productboard", label: "Free Productboard alternative" },
      { href: "/use-cases/startups", label: "Roadmap tool for startups" },
    ],
  },
  changelog: {
    posts: [
      "changelog-tool-guide", "how-to-write-a-changelog", "changelog-best-practices", "changelog-software-compared",
      "changelog-management-tools-compared", "release-notes-for-customers-guide", "intercom-changelog-alternative",
    ],
    links: [
      { href: PUBLIC_DEMO_PATHS.changelog, label: "See Feedlark's own changelog" },
      { href: "/use-cases/mobile-apps", label: "Changelog for mobile apps" },
    ],
  },
  feedback: {
    posts: [
      "customer-feedback-tools-guide", "what-is-product-feedback", "how-to-collect-customer-feedback", "user-feedback-tools",
      "customer-feedback-management-software", "customer-feedback-platform", "customer-feedback-software-guide", "feedback-management-platform-guide",
      "best-customer-feedback-tools", "customer-feedback-management-tools-compared", "customer-feedback-app-case-study", "saas-feedback-management-guide",
      "online-feedback-tool-guide", "feedback-collection-methods-2026", "feedback-management-tool-trends-2026", "saas-customer-feedback-benchmarks-2026",
    ],
    links: [
      { href: PUBLIC_DEMO_PATHS.board, label: "Try Feedlark's own feedback board" },
      { href: "/use-cases/saas", label: "Feedback software for SaaS" },
      { href: "/pricing", label: "Feedlark pricing: free for unlimited voters" },
    ],
  },
  voting: {
    posts: [
      "feature-request-software-guide", "how-to-track-feature-requests", "feature-voting-software-guide", "reduce-duplicate-feature-requests",
      "feature-request-prioritization-framework", "feedback-triage-workflow", "feedback-inbox-guide", "feedback-prioritisation-guide",
      "product-feedback-board-guide", "product-idea-management-guide", "no-login-feedback-guide", "customer-suggestion-box-guide",
      "what-is-a-product-feedback-loop", "close-the-feedback-loop", "feedback-loop-software-guide",
    ],
    links: [
      { href: PUBLIC_DEMO_PATHS.board, label: "Try Feedlark's own feedback board" },
      { href: "/alternatives/nolt", label: "Free Nolt alternative" },
      { href: "/alternatives/frill", label: "Free Frill alternative" },
    ],
  },
  widgets: {
    posts: [
      "feedback-widget-guide", "user-feedback-widget-guide", "website-feedback-widgets-compared", "in-app-user-feedback-guide",
      "software-user-feedback-guide", "beta-tester-feedback-guide", "customer-feedback-portal-guide", "client-feedback-tools-for-agencies",
    ],
    links: [
      { href: "/use-cases/mobile-apps", label: "In-app feedback for mobile apps" },
      { href: "/use-cases/agencies", label: "Client feedback boards for agencies" },
    ],
  },
  analysis: {
    posts: [
      "customer-feedback-analysis", "customer-feedback-analysis-tools", "feedback-analytics-software-guide", "zendesk-cx-trends-2026-analysis",
      "saas-churn-benchmarks-2026-analysis", "saas-customer-feedback-benchmarks-2026",
    ],
    links: [{ href: "/use-cases/saas", label: "Feedback software for SaaS" }],
  },
  canny: {
    posts: ["best-canny-alternatives", "canny-pricing-explained", "canny-io-pricing-breakdown-2026"],
    links: [{ href: "/alternatives/canny", label: "The free Canny alternative" }],
  },
  featurebase: {
    posts: ["featurebase-alternatives"],
    links: [{ href: "/alternatives/featurebase", label: "The free Featurebase alternative" }],
  },
  nolt: {
    posts: ["nolt-alternatives"],
    links: [{ href: "/alternatives/nolt", label: "The free Nolt alternative" }],
  },
  indie: {
    posts: ["get-free-indie-hackers-comments", "free-roadmap-creator-tools", "open-source-roadmap-tools-compared"],
    links: [{ href: "/use-cases/indie-hackers", label: "Free feedback board for indie hackers" }],
  },
};

/**
 * Guides that earn impressions but sit past page one (Search Console, 90 days to
 * 2026-12-10). Related-guide lists rank them higher so they pick up links.
 */
export const LIFT_POSTS: string[] = [
  "open-source-roadmap-tools-compared",
  "best-roadmapping-tools",
  "online-roadmap-tools-compared",
  "free-roadmap-creator-tools",
  "what-is-a-product-feedback-loop",
  "roadmap-software-free-buyers-guide",
  "nolt-alternatives",
  "featurebase-alternatives",
  "roadmunk-free-alternative",
  "best-customer-feedback-tools",
  "customer-feedback-management-software",
  "how-to-write-a-changelog",
  "customer-feedback-tools-guide",
];

/** Guides the footer points at on every page: the ones with the most impressions. */
export const FOOTER_GUIDES: SiteLink[] = [
  { href: "/blog/open-source-roadmap-tools-compared", label: "Open source roadmap tools" },
  { href: "/blog/free-roadmap-creator-tools", label: "Free roadmap tools" },
  { href: "/blog/best-roadmapping-tools", label: "Best roadmapping tools" },
  { href: "/blog/customer-feedback-tools-guide", label: "Customer feedback tools" },
  { href: "/blog/how-to-write-a-changelog", label: "How to write a changelog" },
];

export function topicsOfPost(slug: string): string[] {
  return Object.entries(TOPICS)
    .filter(([, t]) => t.posts.includes(slug))
    .map(([name]) => name);
}

/** Pages (not guides) that sit beside one guide: alternatives, use cases, demo pages. */
export function linksForPost(slug: string, limit = 4): SiteLink[] {
  const out: SiteLink[] = [];
  for (const name of topicsOfPost(slug)) {
    for (const l of TOPICS[name].links) if (!out.some((x) => x.href === l.href)) out.push(l);
  }
  for (const [c, slugs] of Object.entries(COMPETITOR_GUIDES)) {
    if (slugs.includes(slug)) out.push({ href: `/alternatives/${c}`, label: `The free ${c[0].toUpperCase()}${c.slice(1)} alternative` });
  }
  for (const [u, slugs] of Object.entries(USE_CASE_GUIDES)) {
    if (slugs.includes(slug)) out.push({ href: `/use-cases/${u}`, label: USE_CASE_LABELS[u] ?? u });
  }
  const seen = new Set<string>();
  return out.filter((l) => (seen.has(l.href) ? false : (seen.add(l.href), true))).slice(0, limit);
}

export const USE_CASE_LABELS: Record<string, string> = {
  saas: "Feedback software for SaaS",
  "indie-hackers": "Free feedback board for indie hackers",
  startups: "Feedback and roadmap tool for startups",
  "mobile-apps": "In-app feedback for mobile apps",
  agencies: "Client feedback boards for agencies",
};
