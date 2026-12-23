import { withSentryConfig } from "@sentry/nextjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
    ],
  },
  // Allow building even if a stray lint/type warning appears in CI; we run
  // `tsc --noEmit` + vitest separately and gate on those.
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    // Dogfood: our own public board lives at /b/feedlark; expose it under /feedback.
    return [
      { source: "/feedback", destination: "/b/feedlark", permanent: false },
      { source: "/feedback/roadmap", destination: "/b/feedlark/roadmap", permanent: false },
      { source: "/feedback/changelog", destination: "/b/feedlark/changelog", permanent: false },
      // Consolidated blog posts (SEO content audit 2026-10-07): 301 to the surviving guide.
      { source: "/blog/best-free-roadmap-tools", destination: "/blog/free-roadmap-creator-tools", permanent: true },
      { source: "/blog/feedback-widget-for-website", destination: "/blog/website-feedback-widgets-compared", permanent: true },
      { source: "/blog/feature-request-board-guide", destination: "/blog/feature-request-software-guide", permanent: true },
      { source: "/blog/product-changelog-explained", destination: "/blog/changelog-tool-guide", permanent: true },
      { source: "/blog/best-product-roadmap-tools", destination: "/blog/best-roadmapping-tools", permanent: true },
      { source: "/blog/free-feedback-widget-guide", destination: "/blog/feedback-widget-guide", permanent: true },
      { source: "/blog/feature-request-tracking", destination: "/blog/how-to-track-feature-requests", permanent: true },
      { source: "/blog/feedback-management-software-explained", destination: "/blog/customer-feedback-management-software", permanent: true },
      // SEO content audit 2026-11-10: merged into the changelog tool guide.
      { source: "/blog/changelog-communication-guide", destination: "/blog/changelog-tool-guide", permanent: true },
      // Indexing fix 2026-12-15: old broken-link URL that never had a page; send to the closest guide.
      { source: "/blog/feature-request-board-what-to-include", destination: "/blog/feature-request-software-guide", permanent: true },
      // Content lifecycle 2026-12-09: the platform guide's unique material merged into the user feedback tools guide.
      { source: "/blog/user-feedback-platform-guide", destination: "/blog/user-feedback-tools", permanent: true },
      // Content lifecycle 2026-12-16: the SaaS management guide merged into the customer feedback management software guide.
      { source: "/blog/saas-feedback-management-guide", destination: "/blog/customer-feedback-management-software", permanent: true },
      // Content lifecycle 2026-12-23: the product roadmap tool guide merged into the product roadmap software guide.
      { source: "/blog/product-roadmap-tool-guide", destination: "/blog/product-roadmap-software-guide", permanent: true },
      // Content lifecycle 2026-12-16: the user feedback widget guide merged into the feedback widget guide.
      { source: "/blog/user-feedback-widget-guide", destination: "/blog/feedback-widget-guide", permanent: true },
    ];
  },
  async headers() {
    // Baseline hardening applied to every response.
    const baseSecurity = [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
    ];
    // Clickjacking protection for surfaces that must NOT be framed. Public board
    // routes (/b/*) are deliberately excluded — the embeddable widget iframes them.
    const noFrame = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    ];
    return [
      { source: "/:path*", headers: baseSecurity },
      { source: "/dashboard/:path*", headers: noFrame },
      { source: "/login", headers: noFrame },
      { source: "/signup", headers: noFrame },
      { source: "/reset", headers: noFrame },
      { source: "/forgot", headers: noFrame },
      { source: "/check-email", headers: noFrame },
      {
        // The embeddable widget script must be loadable cross-origin.
        source: "/widget.js",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" },
        ],
      },
      {
        // Feeds and the generated social image are resources, not pages: keep them out of the index.
        source: "/b/:wsSlug/changelog/rss",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/opengraph-image",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/api/widget/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

// Sentry wraps the build to upload source maps (skipped without an auth token).
// tunnelRoute: true picks a random path per build so ad blockers do not drop reports.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG || "maxed-labs",
  project: process.env.SENTRY_PROJECT || "feedlark_web",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
});
