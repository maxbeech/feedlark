# Changelog

## 2026-12-26: login offers a new confirmation link

Why: in the 28 days to 25 Dec 2026, 22 people signed up and none reached the dashboard from a confirmation link. Login visits rose from 5 to 15 in the same windows. An unconfirmed account that tried to log in got "Please confirm your email first. Check your inbox for the link." and nothing else. The login form had no resend control and no link to the confirm page.

- **Resend beside the login error** (`src/components/auth-form.tsx`). When the password is right and the account is unconfirmed, the form shows "Didn't get the link? Send a new one." with the existing resend control. The control is a sibling of the login form, not nested in it.
- **The address is returned only after the password matches** (`src/lib/actions/auth.ts`). `loginAction` adds `email` to the `email_unverified` result. A wrong password still returns only "Invalid email or password.", so the account is not revealed.
- **Not changed.** Confirmation email delivery. The sending domain and DMARC are a platform setting, and the open Task for it is unchanged.
- **Tests.** `test/login-unverified-resend.test.ts`: the email comes back with a right password and not with a wrong one; a confirmed account still logs in. `test/auth-form-resend.test.tsx`: the resend control renders only after an unconfirmed login with an address, and the two forms are not nested.
- **TO STILL TEST (live):** sign up with a new address, do not confirm, then log in on https://www.feedlark.com/login with the right password. The "Send a new one" control should appear and send mail. Not run: it would create a real account and send a real email.

## 2026-12-25: Sentry noise

- A syntax error from a string that something injected and evaluated is no longer filed. The rules live in `lib/sentry-client-noise.ts`, the copy every product shares (canonical source in `_services`).

## 2026-12-23: consolidate the product roadmap tool guide, refresh roadmap guide pair

Why: the weekly content lifecycle pass (Search Console, 90 days to 22 Dec) marked `product-roadmap-tool-guide` CONSOLIDATE: 2 impressions at position 49.5, on the same intent as `product-roadmap-software-guide`.

- **Guide merged** into `product-roadmap-software-guide`. The survivor gains the "Three broad types of roadmap software" comparison table, the one unique section of the loser. The loser's source file `src/lib/content/blog-product-roadmap-tool.ts` is deleted and removed from `blog.ts`, its SEO override and the related-link topic list in `related.ts`.
- **301** `/blog/product-roadmap-tool-guide` to `/blog/product-roadmap-software-guide` (`next.config.mjs`), covered by `test/seo-routing.test.ts`.
- **Not changed:** visible dates of the survivor. The merge adds one table, not a rewrite.

## 2026-12-17: Funnel tracking gaps: page paths, email confirmation, active return

- **One query per page path.** `page_view` sends `canonicalPagePath(url)`, which drops a doubled `?` (GA4 showed `/dashboard?created=1?created=1`). Root cause in the browser was not reproduced locally; the normalisation is pinned by `test/page-path-and-confirm.test.ts`.
- **Email confirmation is a measured step.** `/api/auth/verify` redirects to `/dashboard?email_confirmed=1`, and `EmailConfirmedTracker` sends `email_confirmed` once per user ref (consent-gated, with the user properties). Previously the confirmed landing had no marker.
- **Active return.** The canonical `active-return-v1` tracker (`src/lib/analytics-return*.ts`, `src/lib/active-return-tracker.tsx`) is mounted beside `<PageViews />` and is gated on `fl_analytics_consent`.
- **Enhanced measurement off.** Google's automatic page changes, forms, site search, outbound clicks, downloads, scrolls and video are disabled on the web stream; page views are sent only by the app.
- **Tests.** `test/page-path-and-confirm.test.ts`: normalisation, the confirmed landing marker, the verify redirect (valid and invalid token) and a pinned user-ref vector.
## 2026-12-16: consolidate two guides, refresh the Roadmunk comparison

Why: the content inventory's 90-day Search Console pass marked two guides with a CONSOLIDATE verdict. Each had a few impressions and overlapped a stronger page on the same topic. The Roadmunk comparison was flagged REFRESH at position 23 with 61 impressions.

- **SaaS feedback management guide merged** into `customer-feedback-management-software`. The survivor gains a "Capturing feedback from customer-facing teams" section with the cross-team capture points. The old URL 301s to the survivor (`next.config.mjs`). The guide is removed from `src/lib/content/blog-feedback-operations.ts`, and related-link lists point at the survivor.
- **User feedback widget guide merged** into `feedback-widget-guide`. The survivor's placement paragraph gains the prompt-wording guidance. The old URL 301s to the survivor. Related-link lists updated.
- **Roadmunk comparison refreshed** (`src/lib/content/blog-reviews.ts`). Adds a section with the vendor's current plans (Starter $19, Business $49, Professional $99 per editor per month, billed annually; 14-day trial; no free plan), sourced to Tempo's roadmap pricing page. Visible date moved to 2026-12-16 because the content changed.
- **Tests.** `test/seo-routing.test.ts` covers both new 301s. `test/content.test.ts` expects eleven surviving publication-week posts.

## 2026-12-11: internal links, search titles and keyword corrections

Why: Search Console (90 days) shows the comparison pages ranking 35 to 70 for "<tool> alternatives" under titles that say "alternative", guides at positions 10 to 30 with no links from the pages that should send them readers, and alternatives and use-case pages that link to no guide at all.

- **Related links** (`src/lib/content/related.ts`, `src/components/related-links.tsx`). Guides now link to the alternatives, use-case and demo pages that match their topic; each alternatives page links to its guides and the other comparisons; each use-case page links to its guides, the other use cases and three comparisons. The existing term-based related-guides picker keeps one slot for a guide with impressions but a position past page one. The footer gains a Guides column with the five guides that earn the most impressions.
- **Title and snippet fitting** (`src/lib/seo.ts`). `pageMetadata` takes one string or a list of candidates, most specific first; the first that fits 60 characters with ` · Feedlark` keeps the brand, otherwise the first that fits drops it, and a snippet is cut at a word boundary instead of mid-word. Social card titles now match the page title.
- **Alternatives titles.** "The free Canny alternative" becomes "Canny alternatives: a free option, unlimited users" (and the same for the other four), because searchers type the plural.
- **Guide overrides** (`src/lib/content/seo-overrides.ts`). Open source roadmap tools is retitled to "Best open-source product roadmap tools: 5 compared" (651 impressions at position 10, the exact query ranks 5 with no click); free roadmap, best roadmapping, online roadmap and the three "<tool> alternatives" guides are retitled. On-page headlines are unchanged.
- **Plan** (`docs/seo_geo_content_plan.md`, section 6). Corrects volumes, adds release notes software, and records that the indie hackers comments query is people wanting engagement bought.
- **Proposals, not applied** (`docs/link-keyword-sweep-2026-12-11.md`). Nothing was noindexed, redirected or deleted.
- **Tests.** `test/related-links.test.ts`: every slug is real, every guide is in a topic and links to a page beside it, every alternatives and use-case page is linked from a guide, lift guides are reachable, titles fit 60 for every competitor, overrides fit and contain no dashes.


## 2026-12-10

- Sentry logs quota: the console integration now forwards only `warn` and `error` to Sentry logs. `log` and `info` lines stay in the host logs. The previous setting sent every console line, which used up the shared monthly logs allowance.

## 2026-12-09: Consolidate the user feedback platform guide into the user feedback tools guide

- `user-feedback-platform-guide` (3 impressions in 90 days, average position 39) is merged into `user-feedback-tools` (24 impressions, position 25). The survivor gains a platform-differentiators section, a stage-matching table and a short evaluation exercise.
- `/blog/user-feedback-platform-guide` now 301s to `/blog/user-feedback-tools`. The page is removed from the blog data, so it drops out of the sitemap.
- `user-feedback-tools` carries a 9 December 2026 date after the substantive update.
- `test/seo-routing.test.ts` asserts the new redirect points at a published post.

## 2026-12-07: One JSON-LD document per script tag

- Pages that describe several things (the home page has Organization, WebSite, SoftwareApplication and FAQPage) now render one JSON-LD object with a single `@context` and an `@graph`, not a bare array. Readers that take `@context` straight off the parsed script, such as the browser script behind FEEDLARK_WEB-1, no longer throw (`jsonLdDocument` in `src/lib/structured-data.ts`).

## 2026-12-01: Clarify free roadmap plans and feedback-loop practice

- Updated the free roadmap software guide to reflect Productboard's current free Spark account, distinguish its AI credits from a free roadmap suite, and link to Productboard's own support and pricing pages.
- Reworked the product feedback loop guide's opening answer and replaced a one-size-fits-all cycle length with a practical weekly review and release-notification cadence.
- Added content regression checks for both updates.

## 2026-11-26: Content lifecycle refresh of two roadmap guides

- `online-roadmap-tools-compared`: prices and free-plan terms re-checked against each vendor's pricing page. Aha! ($59 per user a month billed annually, 30-day trial), Roadmunk ($19 per editor billed annually, 14-day trial, pricing now on Tempo's site) and Productboard (per maker, five-maker minimum, quote only) were corrected, and ProductPlan's free-plan claim was replaced with its per-builder billing. The table and takeaways were updated to match.
- `roadmap-software-free-buyers-guide`: Featurebase's free plan is corrected to one teammate seat with unlimited end users (it previously read as no cap). The Productboard row now says no free plan is listed, and the Canny paragraph cites its current $79 a month billed-yearly Pro price.
- Both posts carry a 26 November 2026 date after the substantive update.

## 2026-11-17: llms.txt links the about page and SaaS use case

- `/llms.txt` now also lists `/about` and `/use-cases/saas`, two live public pages that AI assistants could not previously discover from it. No docs, tools or API page exists yet, so none is linked.
- `test/seo-routing.test.ts` asserts both links appear in the served llms.txt.

## 2026-11-10: Blog consolidation pass 4

- Merged `changelog-communication-guide` into `changelog-tool-guide`: the outcome-led writing advice and a release-note checklist moved across. The old URL 301s to the survivor (`next.config.mjs`). The guide's entry is removed from the feedback-operations publication set, so it drops out of the sitemap.
- `test/content.test.ts` now expects thirteen surviving publication-week posts; `test/seo-routing.test.ts` asserts the new redirect and that the removed slug is gone.

## 2026-11-06: active return measurement

- Record first measured visits and intentional returns using the shared three-hour, seven-day browser contract.
- Preserve the product analytics boundary and add regression tests for passive tabs, continuous sessions, consent and storage errors.

## 2026-11-05: Blog consolidation pass 3

- Merged `feature-request-tracking` into `how-to-track-feature-requests`: the "simple test" and "never getting built" sections and the "should every request get built" FAQ moved across. The old URL 301s to the survivor.
- Merged `feedback-management-software-explained` into `customer-feedback-management-software`: the "missing software" scenario moved across. The old URL 301s to the survivor. The routing test now points at the survivor.

## 2026-11-04: llms.txt links the live demo roadmap and changelog

- `/llms.txt` now lists the public demo roadmap and changelog alongside the demo board, so AI assistants can find the two pages that describe what the product ships. No docs, tools or API page exists yet, so none is linked.
- `test/seo-routing.test.ts` asserts both links are present.

## 2026-10-27: Blog consolidation pass 2

- Merged `best-product-roadmap-tools` into `best-roadmapping-tools`: its integration-depth and common-mistakes sections moved across, and the old URL 301s to the survivor.
- Merged `free-feedback-widget-guide` into `feedback-widget-guide`: the free-plan checks moved into the survivor's context, and the old URL 301s to the survivor.
- `next.config.mjs` gained the two permanent redirects. No internal links pointed at the removed slugs.

## 2026-10-08: Machine-readable pricing and AI-crawler policy

- **Explicit AI-crawler access.** `robots.txt` now names GPTBot, ClaudeBot, PerplexityBot, Google-Extended and CCBot and allows them everywhere except the private paths, the same as all other crawlers.
- **Pricing from one source.** The SoftwareApplication Pro offer and `/llms.txt` read the Pro price and seat limit from `src/lib/plans.ts`, so they cannot drift from what the product charges. The offer also states the price as a monthly, per-admin-seat `UnitPriceSpecification`.
- **FAQ schema text.** FAQPage answers keep the link label and drop the markdown link syntax, so the structured data matches the visible answer.
- **Tests.** `test/seo-routing.test.ts` covers the crawler groups, the parsed Pro offer, the llms.txt price and FAQ text.

## 2026-10-07: Blog consolidation

- Removed four overlapping posts and 301-redirected each to the stronger guide on the same topic: `best-free-roadmap-tools` to `free-roadmap-creator-tools`, `feedback-widget-for-website` to `website-feedback-widgets-compared`, `feature-request-board-guide` to `feature-request-software-guide`, `product-changelog-explained` to `changelog-tool-guide`. Internal links updated; the posts leave the sitemap with their source.

## 2026-10-07: Sentry scrubber security pass

- **Long secrets.** JWTs, bearer tokens, vendor keys (`sk_`, `whsec_`, `hlm_sk_`, `sntrys_`) and `key=value` secrets of any length are now redacted whole. The old bounded patterns left the tail of anything longer than their limit.
- **Truncation.** The 10k cut backs up to the previous delimiter, so half a secret can never survive at the boundary.
- **Encodings, URLs and key names.** URL queries and fragments (OAuth and magic-link tokens), percent-encoded emails, `Bearer%20...`, `token%3D...`, escaped JSON, `Authorization: Basic ...`, connection-string credentials and keys such as `passwd`, `pwd`, `jwt` and `Set-Cookie` are covered at any depth.
- **Fail closed, no bypass.** Events, transactions, breadcrumbs and logs are dropped if scrubbing throws. A second deep pass scrubs stack-frame vars, spans, contexts and tags, feedback events included (only the reporter's own `contexts.feedback` and user are kept).
- **Tests.** `test/scrub-hardening.test.ts` covers long JWTs, varied key lengths, secrets straddling the truncation boundary, hostile 20k strings, key variants and fail-closed behaviour.

## 2026-10-07

- **Sentry scrubber hardened.** It now fails closed (a scrubber that throws drops the event, log, breadcrumb or transaction instead of sending it raw), cuts strings over 10k characters before matching, and uses bounded linear-time patterns. Feedback events are scrubbed like any other, keeping only the reporter's own form and name/email. Capture context is ids, counts and short strings only. Tests added for hostile input and throwing scrubbers.

## 2026-10-06

- **Sentry, properly.** Errors, logs and user feedback now go to the `feedlark_web` project. Browser, server and edge share one set of options (`src/lib/sentry-options.ts`); console output is forwarded as structured logs; the tunnel route stays on a random path.
- **Scrubbing.** One scrubber (`src/lib/scrub.ts`) covers events, logs, breadcrumbs, transactions and spans: emails, phone numbers, JWTs, bearer tokens, API keys (`sk_`, `whsec_`, `hlm_sk_`, `sntrys_` and so on) and secret-named fields are redacted, and query strings are stripped from URLs.
- **Send feedback.** A "Feedback" control in the dashboard header (name and email pre-filled) and in the marketing footer opens Sentry's form.
- **Failures become Issues.** Stripe webhook and checkout, cron sweep, custom-domain calls, email sends, seat sync, ship notifications and the rate limiter now report through `captureServerError` instead of only logging or swallowing the error.
- Removed `sentry.server.config.ts` and `sentry.edge.config.ts` (folded into `instrumentation.ts`). Tests extended to cover `.tsx`.

## 2026-09-30

- **Hosting moves from Vercel to Helm7** (Supabase unchanged). `vercel.json`, the `deploy` script and `@vercel/analytics` are gone; `npm start` honours `$PORT`; Sentry's environment comes from `NODE_ENV`.
- **Cron fails closed.** `/api/cron/ship-notifications` answered anyone when `CRON_SECRET` was unset. It now returns 503 when unset and 401 when wrong, with a constant-time compare. It runs as a Helm7 cron service (`7 3 * * *`).
- **Rate limits can no longer be dodged.** The client IP came from the first `X-Forwarded-For` entry, which a visitor can set. It now uses `X-Helm7-Client-Ip`, then `X-Real-IP`, then the last forwarded hop.
- **Custom domains use Helm7.** Saving a domain attaches it to the Feedlark product through Helm7's domains API and shows the CNAME to add; clearing it, or a downgrade to Free, detaches it. It fails with a message when Helm7 is not configured, and only names under the customer's own domain are accepted. Needs `HELM7_API_KEY` and `HELM7_PRODUCT_ID`.
- The middleware treats Helm7's own hosts (`*.helm7.app`) as Feedlark, not as customer domains.
- Privacy page names Helm7 and Supabase as processors.
- Added `test/no-vercel.test.ts`.

## 2026-09-20

- **Search indexing**: made `https://www.feedlark.com` the hard fallback canonical origin across metadata, JSON-LD, feeds and shared public links. The apex remains a 308 redirect to `www`.
- **Sitemap**: removed the redirect-only `/feedback` alias and now lists the final live board, roadmap and changelog URLs directly. Static search metadata and marketing routes use one-week ISR.
- **Comparison pages**: expanded the five alternative pages with product-specific evaluation guidance and current official pricing sources, checked on 20 September 2026.

## Unreleased

- **Analytics:** instrumented user journeys for OpenHelm. Refreshed `src/lib/openhelm-analytics*` from the shared
  service (adds `identify()`), and added `login`, `paywall_shown`, `sign_up_failed`, `login_failed`,
  `checkout_failed`, `checkout_cancelled` and `purchase_confirmation_failed` beside the existing `sign_up`,
  `board_created`, `post_shipped`, `begin_checkout` and `purchase`. Each failure carries a short `reason` code, never
  free text. Nothing is sent unless `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set.
- **Analytics identity:** signed-in dashboard pages set `oh_user_ref` (first 16 hex of SHA-256 of the user id, computed on
  the server) and `oh_plan` (`free` or `paid`). `paid` means the workspace the user is working in is on Pro.
  `purchase` identifies the user as `paid` first, so it already carries the new plan.
- **Checkout:** a failed start now returns to Settings with a notice instead of a 500 or bare JSON, and cancelling
  Checkout returns to `/dashboard/settings?checkout=cancelled`. `purchase` is now sent only when the return was
  actually reconciled as paid, not on any `?upgraded=1` return.
- **Privacy:** `/check-email` no longer carries the address in its URL (analytics records page URLs). The address
  and the user's ref are kept in a 24 hour httpOnly cookie instead.
- **Content:** added 15 publication-ready, source-linked feedback-operations posts across Academy, News and Reviews. The set targets the remaining feedback, voting, portal, release-communication and idea-management opportunities from the SEO/GEO plan; every post is included automatically in the blog and sitemap.
- **Blog UX:** added an accessible, generated table of contents to every blog post. New post records can now retain their supporting and long-tail keyword sets alongside the primary keyword.
- **Billing recovery:** Stripe webhook events are recorded only after the
  matching entitlement write succeeds, so a transient database failure remains
  retryable instead of stranding a paid workspace on Free. A signed-in return
  from Checkout now independently verifies the paid session and repairs a
  delayed/missed upgrade for its owning workspace.

## 0.6.1 - 2026-06-26

Finish-list infrastructure, done with the Supabase Postgres we already have (no new paid services).

### Added / Changed
- **Rate limiting on Postgres** (replaces Upstash): a fixed-window counter in a `rate_limits` table behind the same `checkRateLimit()` API; same limits on login/signup/reset/verify/post/comment/vote (+ client-error). Removed `@upstash/ratelimit` and `@upstash/redis`. Verified on prod (30 allowed, then 429).
- **Error monitoring on Postgres** (replaces Sentry): server errors via `instrumentation.onRequestError` and client errors via `/api/client-error` write to an `error_events` table (queryable through the Supabase MCP). Removed `@sentry/nextjs`. Verified on prod.
- **Stripe Tax enabled**: confirmed Tax is active on the account and set `STRIPE_TAX_ENABLED=true`; checkout now collects VAT + tax IDs (verified a live `automatic_tax` session).
- **Stripe Billing Portal** activated earlier (live config) so customers can cancel / update cards.
- Daily cron now also sweeps expired rate-limit buckets and error events older than 30 days.
- Privacy subprocessor list trimmed to Vercel / Supabase / Stripe / Resend.
- **Removed the unused Turso database** (deprovisioned the Vercel integration resource).

## 0.6.0 - 2026-06-26

Database migrated from Turso (libSQL/SQLite) to Supabase (Postgres).

### Changed
- **Drizzle dialect**: `sqlite-core` → `pg-core`. Booleans are real `boolean` columns; timestamps stay Unix-epoch `bigint` so all date handling is unchanged.
- **Driver**: `@libsql/client` → `postgres-js` against the Supabase transaction pooler (`prepare:false`, serverless-friendly). `@libsql/client` removed.
- **Edge middleware**: custom-domain lookup now uses the Supabase REST API (service-role, edge-safe) instead of an edge libSQL client — middleware bundle shrank ~35%.
- Driver-specific fixes: `db.execute` for raw SQL; `.returning().length` instead of `.rowsAffected` (webhook idempotency, ship-claim).
- `DATABASE_URL` / `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` replace `TURSO_*` in Vercel + `.env.example`.

### Data & security
- All existing data migrated and verified (2 users, 2 workspaces, 2 boards, 7 posts, 141 votes, 2 changelog entries) — the dogfood `/b/feedlark` roadmap is intact.
- RLS enabled (deny-all) on all 12 tables; the app uses the direct Postgres role (bypasses RLS), so the public Data API exposes nothing. Locked down a pre-existing `anon`-executable `SECURITY DEFINER` function. Supabase MCP wired into the project.
- Verified on production: `/api/health` db:up, board reads, vote write+recount (42→43→42), signup write + verification gate.

## 0.5.0 - 2026-06-25

Production-readiness hardening for real paying customers (billing correctness, abuse protection, reliable email, legal + observability).

### Billing correctness
- Cancellation now cleans up paid resources: clears the custom domain and prunes extra admin seats + pending invites back to the single free seat (previously left orphaned and free).
- `past_due`/`unpaid`/`incomplete` are a grace state that keeps Pro (Stripe Smart Retries recover most); only a real cancel/delete downgrades.
- Webhook idempotency ledger (`stripe_events`) so Stripe's at-least-once retries don't re-run side-effects.
- Checkout redirects existing live subscribers to the Billing Portal instead of creating a second subscription; collects billing address; `automatic_tax`/`tax_id_collection` gated behind `STRIPE_TAX_ENABLED`.
- Pinned Stripe API version.

### Abuse & security
- Rate limiting (Upstash, fail-open until provisioned) on login, signup, password reset, verification resend, post, comment and vote (plus a per-IP vote cap).
- Email verification on signup (only enforced when email is configured; invited users and password reset auto-verify). New `/check-email` page + resend; `/api/auth/verify`.
- Stateless session revocation via `users.session_epoch` embedded in the JWT, bumped on password reset (which also makes reset links single-use).
- Timing-safe login (constant-work bcrypt compare; no user enumeration); bcrypt cost 10 → 12.
- Security headers globally (HSTS, nosniff, Referrer-Policy, Permissions-Policy) and clickjacking protection on dashboard + auth surfaces (public `/b/*` left frameable for the widget).

### Email closed-loop
- Ship notifications are queued (no recipient cap — the old 500 silent drop is gone) and drained in the background via `after()`, with a daily cron backstop and retries.
- Resend Batch API with `List-Unsubscribe` one-click headers (Gmail/Yahoo bulk compliance); `/api/unsubscribe` and a Svix-verified `/api/resend/webhook` that auto-suppresses bounces/complaints.

### Legal & observability
- Substantive Terms, Privacy (named subprocessors, UK/EU GDPR rights, retention, contact) and a Cookie notice; footer link.
- Sentry error monitoring (server via instrumentation; client dynamically imported to stay out of the first-load bundle); Vercel Analytics; `/api/health` DB readiness probe.

### Schema
- Added `stripe_events`, `email_suppressions`; `ship_notifications` queue columns; `users.email_verified` / `users.session_epoch` (existing users backfilled to verified). Applied to production Turso.

## 0.4.1 - 2026-06-25

Go-live: real payments and the custom domain.

### Fixed
- **Authed dashboard 500**: every `/dashboard/*` route server-errored because the dashboard layout passed Lucide icon *components* (functions) to the `"use client"` `NavTabs`, which React Server Components cannot serialise across the server/client boundary. Now passes pre-rendered icon elements (`ReactNode`). Verified end-to-end: Boards, Changelog, Team and Settings all render.

### Launch configuration
- **Stripe live**: created the live "Feedlark Pro" product, a $19/mo per-seat price and a live webhook (`https://www.feedlark.com/api/stripe/webhook`) on a dedicated Feedlark Stripe account; swapped `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY` and `STRIPE_WEBHOOK_SECRET` to live. The upgrade flow creates a real `cs_live_…` Checkout session showing Feedlark Pro at US$19.00/month.
- **Custom domain live**: `feedlark.com` resolves; apex 308-redirects to `www`. Flipped `NEXT_PUBLIC_SITE_URL` to `https://www.feedlark.com` (canonical, non-redirecting host) so canonical/OG tags, Stripe success/cancel URLs and email links all avoid a redirect hop.

## 0.4.0 - 2026-06-20

A complete, compelling Pro tier and the production billing/email wiring for launch.

### Added (Pro)
- **Team & seats**: invite teammates by email, a pending-invites list, remove members, and a 7-day tokenised accept flow. New teammates sign up through the invite link and join the workspace directly (no stray personal workspace). Owner-only management; Free stays single-seat.
- **Per-seat billing**: checkout starts at the current admin count, and adding or removing a teammate syncs the Stripe subscription quantity (prorated). Honestly "$19 per admin seat, never per voter."
- **Workspace switcher**: users who belong to more than one workspace can switch the active one from the dashboard header; every dashboard query and billing action follows the active workspace.
- **Duplicate merge**: the smart-duplicate detector now has a one-click "merge" that moves votes (deduped per voter) and comments into the top post and deletes the rest.
- **Internal notes**: private team notes on any post, never shown on public pages.
- **CSV export**: download a board's feedback as CSV.
- Plan features are now a single source of truth (`PRO_FEATURES`) shared by the pricing page and the in-app billing card.

### Launch configuration
- Stripe product, $19/mo price and webhook endpoint created via the Stripe CLI; `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY` and `STRIPE_WEBHOOK_SECRET` wired into production.
- Resend wired (`RESEND_API_KEY`, `EMAIL_FROM=noreply@mail.feedlark.com`); transactional + notification email activates once the sending domain's DNS verifies.
- Domain references made consistent and env-driven (`feedlark.com`); the embeddable widget de-emojified and rebranded.

## 0.3.0 - 2026-06-19

A full design and quality pass: a distinctive, premium, human-feeling identity plus a second round of bug fixes.

### Design
- **New visual identity.** Editorial display serif (Fraunces) paired with Inter, a warm "paper" palette (warm ink, cream, sand) that agrees with the brand orange, a refined lark logo, soft layered shadows, and a blueprint-grid + grain texture replacing the generic dotted background. Single source of truth in `tailwind.config.ts`, `globals.css` and `ui.tsx`.
- **Interactive, app-accurate mockups.** A reusable mockup library (`components/marketing/mockups/`) that mirrors the real product: a clickable hero board you can actually upvote, a roadmap board, a changelog feed, an embeddable-widget preview, and a signature "ship it" loop demo where one click moves a card to Shipped, writes the changelog and notifies voters.
- **Marketing rebuilt** around those mockups: new home (hero, growth-tax comparison, loop demo, feature rows), pricing, alternatives, use-cases, blog and about, all with the new system.
- **App + public boards** brought onto the system: active-state nav tabs, warm dashboard and board chrome, premium auth screens, branded 404 / error / loading states.

### De-AI'd copy
- Removed every em dash from user-facing copy and rewrote AI-cliché phrasing across pages, content and email/changelog templates. Added a test that fails the build if an em or en dash reappears in the copy files.

### Fixed
- **Private boards are now actually private.** Posts on private boards no longer leak onto the public roadmap, its JSON-LD, or the public post-detail page.
- **Password reset no longer falls back to a known dev secret** in production; it shares the single hardened `authSecret()` with sessions.
- **Status integrity:** "complete" can only be reached through the ship-loop, so a post can never show as "Shipped" without a changelog behind it; shipped posts can be reopened.
- **Stripe webhook** now verifies the Pro price and a paid status before granting Pro, and handles `subscription.created`.
- **Custom domains** are enforced unique, so one cannot hijack another workspace's routing.
- Stronger email validation (no more storing/emailing `a@`), authoritative vote recount on new posts, and consistent ISR revalidation of every public surface on writes/deletes.

## 0.2.0 - 2026-06-19

Critical pre-launch audit pass (independent code review + UX review) — hardening to seed-startup quality.

### Fixed
- **Vote count integrity**: recompute from authoritative `COUNT(votes)` on every vote; race-tolerant (unique-index conflicts caught); no more drift.
- **Markdown rendering**: changelog bodies (incl. the auto-generated "ship it" entry) now render `**bold**` / links via a safe React renderer instead of showing literal asterisks.
- **Ship-it loop**: idempotent (atomic conditional claim — no duplicate changelog/notifications on double-click); notification emails now sent in parallel + batched (no timeout on popular posts).
- **N+1 queries**: board post-counts via a single grouped query.

### Added
- **Board filtering, sorting & search** on public boards (status chips, Top/New, search) — addresses the #1 Canny complaint.
- **Moderation**: edit/delete posts, delete comments, edit/delete boards, delete changelog entries (all authz-gated); spam **honeypot** on public forms.
- **"Notify me when this ships"** email capture on posts (powers the loop).
- **Password reset** (stateless signed-token flow; graceful when email unconfigured) + "Forgot password?" link.
- **Custom domain**: real host→workspace routing (edge middleware) + Pro settings field with DNS instructions.
- **ISR** on public roadmap/changelog/workspace pages (+ on-demand revalidation on writes) — Vercel free-tier friendly.
- Marketing: two-column hero with a product preview, dynamic **OG image**, **mobile nav**.
- Branded **404 / error / loading** states; "Welcome to Pro" confirmation.

### Changed
- "AI duplicate-clustering" honestly relabeled **"Smart duplicate detection"** (it's deterministic similarity).
- `AUTH_SECRET` now fails hard in production instead of falling back to a known dev secret; accent colour validated as hex.

## 0.1.0 — 2026-06-18

Initial release. Built end-to-end by the OpenHelm Product Factory (Funnel F3).

### Added
- **Auth**: email + password sign-up / login (bcrypt + JWT cookie); workspace + default board auto-created on signup.
- **Feedback boards**: public boards with one-click (no-login) upvoting, posts and comments.
- **Public roadmap**: Planned / In Progress / Shipped, derived automatically from post statuses.
- **Changelog**: admin entries + public page + RSS feed + in-app "what's new" widget.
- **"You asked → We shipped" loop**: shipping a roadmap item auto-creates the changelog entry and notifies every voter who left an email.
- **Embeddable widget** (`/widget.js`): floating feedback button + board modal for any site.
- **Billing**: Stripe Free/Pro (per admin seat), env-gated with graceful 503s.
- **Smart duplicate detection** (Pro): similarity clustering of feedback titles.
- **Marketing + SEO/GEO**: home, pricing, programmatic `/alternatives/*` and `/use-cases/*` pages, a 6-post blog, `sitemap.xml`, `robots.txt`, `llms.txt`, schema.org JSON-LD.
- Vitest suite covering pure logic + SEO content constraints (21 tests).

2026-11-06: The shared GA bootstrap disables implicit page views before startup, so the explicit route tracker owns the initial and subsequent SPA page views. Product value and active-return events remain enabled.

Page-view deduplication uses the actual browser URL at emission, preventing a stale React snapshot from double-counting URL hydration. The four-case Node check runs as `pageview-startup.check.mjs`, independently of Vitest discovery.
