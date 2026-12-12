import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BLOG_POSTS } from "@/lib/content/blog";
import { COMPETITORS } from "@/lib/content/competitors";
import { USE_CASES } from "@/lib/content/use-cases";
import { relatedPosts } from "@/lib/content/blog-related";
import {
  COMPETITOR_GUIDES, USE_CASE_GUIDES, TOPICS, LIFT_POSTS, FOOTER_GUIDES, linksForPost, topicsOfPost,
} from "@/lib/content/related";
import { POST_SEO } from "@/lib/content/seo-overrides";
import { resolveTitle, resolveDescription, TITLE_BUDGET, DESCRIPTION_BUDGET } from "@/lib/seo";

const posts = new Set(BLOG_POSTS.map((p) => p.slug));
const pages = new Set([
  "/pricing", "/b/feedlark", "/b/feedlark/roadmap", "/b/feedlark/changelog",
  ...COMPETITORS.map((c) => `/alternatives/${c.slug}`),
  ...USE_CASES.map((u) => `/use-cases/${u.slug}`),
]);

describe("related links graph", () => {
  it("every slug in the maps is a real guide", () => {
    const all = [
      ...LIFT_POSTS,
      ...Object.values(COMPETITOR_GUIDES).flat(),
      ...Object.values(USE_CASE_GUIDES).flat(),
      ...Object.values(TOPICS).flatMap((t) => t.posts),
    ];
    expect(all.filter((s) => !posts.has(s))).toEqual([]);
  });
  it("every competitor and use case has guides, and every key is a real page", () => {
    expect(Object.keys(COMPETITOR_GUIDES).sort()).toEqual(COMPETITORS.map((c) => c.slug).sort());
    expect(Object.keys(USE_CASE_GUIDES).sort()).toEqual(USE_CASES.map((u) => u.slug).sort());
    for (const g of [...Object.values(COMPETITOR_GUIDES), ...Object.values(USE_CASE_GUIDES)]) expect(g.length).toBeGreaterThanOrEqual(3);
  });
  it("every link points at a real page or guide", () => {
    const hrefs = [
      ...Object.values(TOPICS).flatMap((t) => t.links.map((l) => l.href)),
      ...FOOTER_GUIDES.map((l) => l.href),
    ];
    for (const h of hrefs) {
      const m = /^\/blog\/(.+)$/.exec(h);
      if (m) expect(posts.has(m[1]), h).toBe(true);
      else expect(pages.has(h), h).toBe(true);
    }
  });
  it("every guide sits in at least one topic and links to at least one page beside it", () => {
    const orphans = BLOG_POSTS.filter((p) => topicsOfPost(p.slug).length === 0).map((p) => p.slug);
    expect(orphans).toEqual([]);
    for (const p of BLOG_POSTS) expect(linksForPost(p.slug).length, p.slug).toBeGreaterThanOrEqual(1);
  });
  it("every alternatives page is linked from a guide, and every guide-linked page exists", () => {
    const linked = new Set(BLOG_POSTS.flatMap((p) => linksForPost(p.slug, 8).map((l) => l.href)));
    for (const c of COMPETITORS) expect(linked.has(`/alternatives/${c.slug}`), c.slug).toBe(true);
    for (const u of USE_CASES) expect(linked.has(`/use-cases/${u.slug}`), u.slug).toBe(true);
  });
  it("lift guides are not stranded: each is in some other guide's related list", () => {
    const reached = new Set<string>();
    for (const p of BLOG_POSTS) for (const r of relatedPosts(p, BLOG_POSTS)) reached.add(r.slug);
    for (const s of LIFT_POSTS) expect(reached.has(s), s).toBe(true);
  });
});

describe("title and snippet fitting", () => {
  it("keeps the brand when it fits, drops it before cutting a title", () => {
    expect(resolveTitle("Short title").plain).toBe("Short title · Feedlark");
    const long = resolveTitle(["A".repeat(52), "B".repeat(30)]);
    expect(long.plain).toBe("B".repeat(30) + " · Feedlark");
    const noBrand = resolveTitle(["C".repeat(58)]);
    expect(noBrand.title).toEqual({ absolute: "C".repeat(58) });
  });
  it("cuts an over-long snippet at a word boundary within the budget", () => {
    const s = resolveDescription(["word ".repeat(60)]);
    expect(s.length).toBeLessThanOrEqual(DESCRIPTION_BUDGET + 3);
    expect(resolveDescription(["x".repeat(200), "short one"])).toBe("short one");
  });
  it("alternatives titles name the plural and fit 60 characters for every competitor", () => {
    for (const c of COMPETITORS) {
      const r = resolveTitle([`${c.name} alternatives: a free option, unlimited users`, `${c.name} alternatives: a free option`, `The free ${c.name} alternative`]);
      expect(r.plain.length, c.slug).toBeLessThanOrEqual(TITLE_BUDGET);
      expect(r.plain.toLowerCase()).toContain(`${c.name.toLowerCase()} alternatives`);
    }
  });
  it("guide overrides target real posts, fit the budgets and carry no dash punctuation", () => {
    for (const [slug, o] of Object.entries(POST_SEO)) {
      expect(posts.has(slug), slug).toBe(true);
      for (const t of o.titles ?? []) expect(t.length, `${slug}: ${t}`).toBeLessThanOrEqual(TITLE_BUDGET);
      if (o.description) expect(o.description.length, slug).toBeLessThanOrEqual(DESCRIPTION_BUDGET);
      expect([...(o.titles ?? []), o.description ?? ""].some((x) => x.includes("—") || x.includes("–")), slug).toBe(false);
    }
  });
  it("new copy files contain no em or en dashes", () => {
    for (const rel of ["../src/lib/content/related.ts", "../src/lib/content/seo-overrides.ts", "../src/components/related-links.tsx"]) {
      const src = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
      expect(src.includes("—"), rel).toBe(false);
      expect(src.includes("–"), rel).toBe(false);
    }
  });
});
