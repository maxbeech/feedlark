import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BLOG_POSTS, extractLinks } from "@/lib/content/blog";
import { BLOG_FEEDBACK_OPERATIONS } from "@/lib/content/blog-feedback-operations";
import { COMPETITORS } from "@/lib/content/competitors";
import { USE_CASES } from "@/lib/content/use-cases";

// Copy files whose user-facing text must read like a human wrote it.
const COPY_FILES = [
  "../src/lib/content/blog-feedback-basics.ts",
  "../src/lib/content/blog-feature-requests.ts",
  "../src/lib/content/blog-roadmap.ts",
  "../src/lib/content/blog-changelog-loop.ts",
  "../src/lib/content/blog-feedback-analysis.ts",
  "../src/lib/content/blog-reviews.ts",
  "../src/lib/content/blog-reviews-best-of.ts",
  "../src/lib/content/blog-news.ts",
  "../src/lib/content/blog-feedback-operations.ts",
  "../src/lib/content/competitors.ts",
  "../src/lib/content/use-cases.ts",
  "../src/lib/content/faqs.ts",
  "../src/lib/plans.ts",
  "../src/lib/seo.ts",
  "../src/lib/ship-loop.ts",
];

describe("no AI tells in marketing copy", () => {
  it("contains no em or en dashes (a classic AI tell)", () => {
    for (const rel of COPY_FILES) {
      const src = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
      expect(src.includes("—"), `em dash in ${rel}`).toBe(false);
      expect(src.includes("–"), `en dash in ${rel}`).toBe(false);
    }
  });
});

describe("blog SEO constraints", () => {
  it("titles are <= 56 chars (brand suffix is appended)", () => {
    for (const p of BLOG_POSTS) {
      expect(p.title.length, `title too long: "${p.title}" (${p.title.length})`).toBeLessThanOrEqual(56);
    }
  });
  it("meta descriptions are 140-158 chars", () => {
    for (const p of BLOG_POSTS) {
      expect(p.description.length, `desc len ${p.description.length} for ${p.slug}`).toBeGreaterThanOrEqual(140);
      expect(p.description.length, `desc len ${p.description.length} for ${p.slug}`).toBeLessThanOrEqual(158);
    }
  });
  it("slugs are unique and have content blocks", () => {
    const slugs = BLOG_POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of BLOG_POSTS) expect(p.blocks.length).toBeGreaterThan(2);
  });
  it("explains Productboard's free Spark account separately from a free roadmap suite", () => {
    const guide = BLOG_POSTS.find((post) => post.slug === "roadmap-software-free-buyers-guide");
    const copy = guide?.blocks.map((block) => [block.p, block.h2, ...(block.ul ?? [])].filter(Boolean).join(" ")).join(" ") ?? "";
    expect(copy).toContain("50 AI credits a month");
    expect(copy).toContain("support.productboard.com/hc/en-us/articles/48438638045459-Spark-pricing-and-billing-FAQ");
    expect(copy).toContain("not the same as a free, full-featured public roadmap and feedback product");
  });
  it("answers the feedback-loop query with a definition and a repeatable operating cadence", () => {
    const guide = BLOG_POSTS.find((post) => post.slug === "what-is-a-product-feedback-loop");
    const copy = guide?.blocks.map((block) => [block.p, block.h2, ...(block.ul ?? [])].filter(Boolean).join(" ")).join(" ") ?? "";
    expect(copy).toContain("A product feedback loop is a repeatable cycle");
    expect(copy).toContain("review new feedback once a week");
    expect(copy).toContain("notify its voters as part of the release checklist");
  });
  it("every post has an author and a category", () => {
    for (const p of BLOG_POSTS) {
      expect(p.author, `missing author: ${p.slug}`).toBeTruthy();
      expect(p.category, `missing category: ${p.slug}`).toBeTruthy();
    }
  });
  it("every post has 3-5 FAQs with FAQPage-ready shape", () => {
    for (const p of BLOG_POSTS) {
      expect(p.faqs?.length ?? 0, `faqs count for ${p.slug}`).toBeGreaterThanOrEqual(3);
      expect(p.faqs?.length ?? 0, `faqs count for ${p.slug}`).toBeLessThanOrEqual(5);
      for (const f of p.faqs ?? []) {
        expect(f.q.length, `faq question too short for ${p.slug}`).toBeGreaterThan(5);
        expect(f.a.length, `faq answer too short for ${p.slug}`).toBeGreaterThan(20);
      }
    }
  });
  it("every post has no excessive outbound links", () => {
    for (const p of BLOG_POSTS) {
      const { internal, external } = extractLinks(p);
      expect(internal.length, `internal links for ${p.slug}`).toBeLessThanOrEqual(6);
      expect(external.length, `external links for ${p.slug}`).toBeLessThanOrEqual(5);
    }
  });
  it("every post has at least one table or quote block", () => {
    for (const p of BLOG_POSTS) {
      const hasRichBlock = p.blocks.some((b) => b.table || b.quote);
      expect(hasRichBlock, `no table/quote block in ${p.slug}`).toBe(true);
    }
  });
  it("every post has 450+ words of substantive body copy", () => {
    for (const p of BLOG_POSTS) {
      const words = p.blocks
        .map((b) => [b.p, b.h2, ...(b.ul ?? []), b.quote?.text, ...(b.table?.rows.flat() ?? [])].filter(Boolean).join(" "))
        .join(" ")
        .split(/\s+/)
        .filter(Boolean).length;
      // A 450-word floor allows concise guides, while the FAQ and rich
      // block requirements above prevent thin, templated search pages.
      expect(words, `word count for ${p.slug}`).toBeGreaterThanOrEqual(450);
    }
  });
  it("category is one of the three taxonomy values", () => {
    for (const p of BLOG_POSTS) {
      expect(["Academy", "News", "Reviews"]).toContain(p.category);
    }
  });
  it("has at least one post in each category (format diversity)", () => {
    const cats = new Set(BLOG_POSTS.map((p) => p.category));
    expect(cats.has("Academy")).toBe(true);
    expect(cats.has("News")).toBe(true);
    expect(cats.has("Reviews")).toBe(true);
  });
});

describe("September feedback operations publication batch", () => {
  it("keeps the eleven surviving publication-week posts after the documented consolidations", () => {
    // ea0a063 consolidated free-feedback-widget-guide into feedback-widget-guide.
    // 2026-12-16 lifecycle pass: saas-feedback-management-guide and user-feedback-widget-guide
    // were merged into customer-feedback-management-software and feedback-widget-guide.
    // The redirects are independently checked in seo-routing.test.ts.
    expect(BLOG_FEEDBACK_OPERATIONS).toHaveLength(11);
    expect(BLOG_FEEDBACK_OPERATIONS.some(post => post.slug === "saas-feedback-management-guide")).toBe(false);
    expect(BLOG_FEEDBACK_OPERATIONS.some(post => post.slug === "user-feedback-widget-guide")).toBe(false);
    // 2026-11-10 audit: changelog-communication-guide merged into changelog-tool-guide.
    expect(BLOG_FEEDBACK_OPERATIONS.some(post => post.slug === "changelog-communication-guide")).toBe(false);
    expect(BLOG_FEEDBACK_OPERATIONS.some(post => post.slug === "feedback-widget-guide")).toBe(true);
    expect(BLOG_FEEDBACK_OPERATIONS.some(post => post.slug === "free-feedback-widget-guide")).toBe(false);
    for (const post of BLOG_FEEDBACK_OPERATIONS) {
      expect(post.date, `publication date for ${post.slug}`).toMatch(/^2026-09-(17|18|19|20|21|22|23)$/);
      expect(post.image, `missing featured image for ${post.slug}`).toBeTruthy();
      expect(post.imageAlt?.toLowerCase(), `missing featured-image alt text for ${post.slug}`).toContain(post.keyword.toLowerCase());
      expect(post.supportingKeywords?.length, `supporting keywords for ${post.slug}`).toBeGreaterThanOrEqual(6);
      expect(post.supportingKeywords?.length, `supporting keywords for ${post.slug}`).toBeLessThanOrEqual(12);
      expect(post.longTailKeywords?.length, `long-tail keywords for ${post.slug}`).toBeGreaterThanOrEqual(2);
      expect(post.longTailKeywords?.length, `long-tail keywords for ${post.slug}`).toBeLessThanOrEqual(4);

      const visibleCopy = [
        ...(post.takeaways ?? []),
        ...post.blocks.flatMap((block) => [block.h2, block.p, ...(block.ul ?? []), block.quote?.text, ...(block.table?.head ?? []), ...(block.table?.rows.flat() ?? [])]),
        ...(post.faqs ?? []).flatMap((faq) => [faq.q, faq.a]),
      ].filter(Boolean).join(" ");
      const wordCount = visibleCopy.match(/[A-Za-z0-9]+/g)?.length ?? 0;
      expect(wordCount, `visible word count for ${post.slug}`).toBeGreaterThanOrEqual(1200);

      const { internal, external } = extractLinks(post);
      expect(internal.length, `internal links for ${post.slug}`).toBeGreaterThanOrEqual(3);
      expect(external.length, `authoritative sources for ${post.slug}`).toBeGreaterThanOrEqual(2);
      expect(external.length, `authoritative sources for ${post.slug}`).toBeLessThanOrEqual(5);
    }
  });
});

describe("programmatic SEO pages", () => {
  it("competitor + use-case slugs are unique", () => {
    const cs = COMPETITORS.map((c) => c.slug);
    const us = USE_CASES.map((u) => u.slug);
    expect(new Set(cs).size).toBe(cs.length);
    expect(new Set(us).size).toBe(us.length);
  });
  it("every competitor has a comparison table + at least one FAQ", () => {
    for (const c of COMPETITORS) {
      expect(c.rows.length).toBeGreaterThan(2);
      expect(c.faqs.length).toBeGreaterThan(0);
      expect(c.evaluation.split(/\s+/).length, `thin evaluation for ${c.slug}`).toBeGreaterThanOrEqual(65);
      expect(c.pricingSource, `missing official pricing source for ${c.slug}`).toMatch(/^https:\/\//);
    }
  });
});
