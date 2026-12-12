# Link and keyword sweep, 11 Dec 2026

Search Console property `sc-domain:feedlark.com`, 90 days to 10 Dec 2026: 45 clicks across the site, 21 of them on the home page. Volumes are US Keyword Planner averages checked 11 Dec. Nothing here was noindexed, redirected or deleted.

## Applied (see CHANGELOG)

- Guides, alternatives pages and use-case pages now link to each other by topic (`src/lib/content/related.ts`); footer Guides column.
- Title and snippet fitting; alternatives titles use the plural people search; ten guide retitles.
- Plan section 6 corrects volumes and the picked targets.

## What the data says

- The five alternatives pages have the most commercial intent and the worst positions: `/alternatives/featurebase` 379 impressions at 52, `/alternatives/productboard` 279 at 55 (6 clicks), `/alternatives/nolt` 300 at 35, `/alternatives/frill` 105 at 25, `/alternatives/canny` 104 at 20. Titles and internal links are fixed; what moves them next is backlinks, which is not a code change.
- The guide on the same phrase ranks no better: `featurebase-alternatives` 118 at 41, `nolt-alternatives` 159 at 30, `best-canny-alternatives` 177 at 43. Guide and comparison page compete for "<tool> alternatives".
- `open-source-roadmap-tools-compared` is the best page (651 at 10). "best open-source product roadmap tool" is at position 5 with 129 impressions and no click; the retitle targets it.
- Many rows are noise: long prompt-style queries, "feedlark" brand searches (5 clicks), and "buy indiehackers comments".

## Proposals for a person to approve

1. **Guide versus comparison page for each competitor.** Pairs: `/alternatives/canny` and `best-canny-alternatives`, `/alternatives/productboard` with `productboard-alternatives` and `productboard-free-alternative`, `/alternatives/nolt` with `nolt-alternatives`, `/alternatives/featurebase` with `featurebase-alternatives`. Suggested: keep both, but have the guide cover "other options" and the page cover "switch to Feedlark", and point the guide's first paragraph at the page. Or fold the guide into the page and 301 it. Decide per pair after six weeks of data.
2. **`productboard-free-alternative` and `productboard-alternatives`** answer almost the same query (18 and 9 impressions). Suggested: merge into `productboard-alternatives` and 301 `productboard-free-alternative`.
3. **Customer feedback tools cluster.** `customer-feedback-tools-guide`, `best-customer-feedback-tools`, `user-feedback-tools`, `customer-feedback-management-tools-compared`, `customer-feedback-software-guide`, `customer-feedback-platform` all chase the same head (customer feedback tool 320, software 260). Together 340 impressions across six pages, none above position 14. Suggested: pick `customer-feedback-tools-guide` as the main page, merge the thinnest two into it, 301 them.
4. **Roadmap cluster.** `best-roadmapping-tools`, `online-roadmap-tools-compared`, `free-roadmap-creator-tools`, `open-source-roadmap-tools-compared`, `roadmap-software-free-buyers-guide`, `roadmap-planning-software-guide`, `product-roadmap-software-guide` and `product-roadmap-tool-guide`. The first four earn impressions and have distinct angles; the last four overlap and have 2 to 36 impressions between them. Suggested: merge the last four into `roadmap-software-free-buyers-guide` or `product-roadmap-software-guide`.
5. **`get-free-indie-hackers-comments`** (125 impressions, no clicks). Queries are people wanting engagement bought. Suggested: leave it but do not build on it, or retire it.
6. **`feedback-widget-guide`, `user-feedback-widget-guide`, `website-feedback-widgets-compared`** share a topic; a previous consolidation already merged one. Suggested: merge `user-feedback-widget-guide` into `feedback-widget-guide`.
7. **Release notes software (170 a month, competition 4).** No guide targets it. Add a section to `changelog-software-compared` before writing anything new.

## Not done

- No lint run: the repository has no ESLint configuration (`next lint` prompts to create one). Typecheck and vitest pass.
- No `next build`; no deploy check (a deploy takes about an hour).
- Sitemap unchanged, so none submitted.
- No new pages.
