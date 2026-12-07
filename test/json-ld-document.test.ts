import { describe, expect, it } from "vitest";
import { faqJsonLd, jsonLdDocument, organizationJsonLd, websiteJsonLd } from "@/lib/structured-data";

// FEEDLARK_WEB-1: the home page rendered a bare top-level array, and a reader
// doing doc["@context"].toLowerCase() threw on it.
describe("jsonLdDocument", () => {
  it("wraps several nodes in one object with a single @context and an @graph", () => {
    const doc = jsonLdDocument([organizationJsonLd(), websiteJsonLd(), faqJsonLd([{ q: "Q?", a: "A." }])]);
    expect(Array.isArray(doc)).toBe(false);
    expect(doc["@context"]).toBe("https://schema.org");
    const graph = doc["@graph"] as Record<string, unknown>[];
    expect(graph.map((n) => n["@type"])).toEqual(["Organization", "WebSite", "FAQPage"]);
    expect(graph.every((n) => !("@context" in n))).toBe(true);
  });

  it("leaves a single object unchanged", () => {
    const org = organizationJsonLd();
    expect(jsonLdDocument(org)).toBe(org);
  });

  it("unwraps a one-item array", () => {
    const org = organizationJsonLd();
    expect(jsonLdDocument([org])).toBe(org);
  });
});
