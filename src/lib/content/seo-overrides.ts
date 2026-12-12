/**
 * Search-facing title and snippet overrides for guides. The on-page headline and
 * the article structured data keep the post's own title; only the <title> and
 * the snippet change. Titles are candidates, most specific first (see
 * resolveTitle in lib/seo.ts). Search Console is 90 days to 2026-12-10; volumes
 * are US Keyword Planner averages checked 2026-12-11.
 */
export interface PostSeo {
  titles?: string[];
  description?: string;
}

export const POST_SEO: Record<string, PostSeo> = {
  // 651 impressions at position 10, 4 clicks. "best open-source product roadmap tool"
  // alone has 129 impressions at position 5 and no clicks: say it in the title.
  "open-source-roadmap-tools-compared": {
    titles: ["Best open-source product roadmap tools: 5 compared", "Open source roadmap tools: 5 options compared"],
    description:
      "The best open-source product roadmap tools compared: what each one hosts, what you maintain yourself, and when a free hosted roadmap is the easier choice.",
  },
  // 442 impressions at position 18, one click. "free roadmap tool" is the phrase people type.
  "free-roadmap-creator-tools": {
    titles: ["Free roadmap tools: 6 roadmap creators compared (2026)", "6 free roadmap creator tools compared for 2026"],
  },
  // 602 impressions at position 31 for "roadmapping tool(s)", "roadmap tool" and "public roadmap tool".
  "best-roadmapping-tools": {
    titles: ["Best roadmapping tools compared, with a free option (2026)", "The best roadmapping tools compared (2026)"],
  },
  // "public roadmap tool" 57 impressions at position 35 and "roadmap creator" 140 a month.
  "online-roadmap-tools-compared": {
    titles: ["Online roadmap tools: 6 compared for 2026", "6 online roadmap tools compared for 2026"],
  },
  // Alternatives pages and guides share "<tool> alternatives"; the guide keeps the plural.
  "nolt-alternatives": { titles: ["Nolt alternatives: the best options in 2026", "The best Nolt alternatives in 2026"] },
  "featurebase-alternatives": { titles: ["Featurebase alternatives: the best options in 2026", "The best Featurebase alternatives in 2026"] },
  "productboard-alternatives": { titles: ["Productboard alternatives: the best options in 2026", "The best Productboard alternatives in 2026"] },
  // Titles over 49 characters lose the brand suffix; these fit with it.
  "product-roadmap-tool-guide": { titles: ["Product roadmap tool: what it does and how to pick"] },
  "roadmap-planning-software-guide": { titles: ["Roadmap planning software: a buyer's guide"] },
  "roadmap-software-free-buyers-guide": { titles: ["Free roadmap software: what is actually free in 2026"] },
};
