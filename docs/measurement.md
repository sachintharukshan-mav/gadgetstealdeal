# DealProven measurement baseline

Updated 25 December 2026. Use this as the comparison point for the next 7, 14 and 28 days.

## What changed on 24 December

- `/go/:id` now requires the `dp_visit` cookie set by page JavaScript, a same-origin referrer and browser navigation headers. Rejected requests return 404 and never redirect to AliExpress or write a row.
- Cloudflare WAF rate limit on `/go/` (zone rule, 5 requests per 10 seconds per IP/colo, 10 second block; free-plan limits).
- Accepted clicks are sent to Analytics Engine dataset `gsd_clicks` (binding `CLICK_EVENTS`). D1 `clicks` is now only a fallback and held 0 rows after the purge.
- 45,757 legacy click rows (4–24 December) were archived to D1 table `clicks_archive_2026_12_24` and removed from `clicks`.
- Analytics Engine currently shows 2 accepted clicks, both synthetic verification clicks from 24 December (15:36 and 15:56 UTC, product `3256812600610362`, referrer `/products/demo/`). Treat them as test data, not demand.
- HTML no longer runs through edge middleware. Functions only receive `/go/*` and `/api/*`; the `www` redirect is a Cloudflare Bulk Redirect rule.
- Turnstile is static markup and lazy-loads the script near a form; no third-party script at page load.
- Sitemap: 361 URLs (286 curated product pages + 24 category hubs + 25 guides + index/support pages). 3,850 active products are `noindex, follow` and absent from listings. Curated allowlist: 295 IDs, 286 live active products at this baseline.

## Google Search Console baseline before the changes (16–22 December)

Performance export ("Last 3 months" filter, site age 7 days):

- **758 impressions, 4 clicks, 0.5% CTR, average position 14.3**
- Pages with impressions: 157
- Impressions by template: articles 573 (72%), products 163 (21%), categories 29, brands 10, price-drops 7, home/other 12
- Product pages: 108 with any impression; 85 had exactly one impression; 2 clicks from 1 product page
- Clicks came from: `obdpeak-k9-max-123-inch-4k-dash-cam-wireless-carplay-android-auto-gps-navigation-221589` (2), `best-e-readers-under-150` (1), `categories/home-office` (1, old www URL)
- Top queries: coffee maker under 100 (65 impressions, pos 10.85), best e-reader under $150 (37, pos 6.86), best massage gun under $50 (20, pos 9.4), best portable projector under $150 (16, pos 9.31)
- Product snippets: 144 impressions, 2 clicks, position 10.62

Page indexing (24 December export, before pruning):

- Indexed 1.44K total; "All submitted pages": 836 indexed of 4,296 sitemap URLs (19.5%)
- Not indexed 5.1K: Blocked by robots.txt 887 (`/go/` URLs, benign), Alternate page with canonical 322 (legacy www URLs), 404 53, Excluded by noindex 48 (pagination), Page with redirect 4, Discovered – currently not indexed 2,983, Crawled – currently not indexed 806
- Sitemap `sitemap-index.xml`: status Success, last read 24 Dec, 4,296 discovered pages
- Manual Actions: **No issues detected** (checked 24 December)
- Security Issues: **No issues detected** (checked 24 December)
- Product snippets: **16 valid, 0 invalid**; requested improvements: missing `availability`, `aggregateRating`, `review` on 16 items. `availability`/`itemCondition` were added to the Offer schema on 24 December; aggregateRating and review remain intentionally absent because we do not collect/fabricate ratings or reviews.
- Bing: `site:dealproven.com` returned **0 results** on 24 December; IndexNow key file is live (200) and deploy submitted the 361-URL sitemap successfully (HTTP 200). Bing Webmaster Tools is verified and dealproven.com is in the account; see the 25 December Bing audit below.

## 25 December indexing audit

GSC Page indexing still shows the pre-curation export ("Last update 12/21/26"; sitemap last read 24 Dec with the old 4,296-page sitemap), so its buckets are stale. Live checks on 25 December:

- Live sitemap: 368 URLs, all 200, indexable, self-canonical, unique titles and descriptions. Local build: 361 indexable pages = sitemap, 3,907 noindex pages, none of them in the sitemap.
- Crawl buckets are expected: Blocked by robots.txt 887 = `/go/` affiliate links (intentional); 404 53 = removed products; Excluded by noindex 48 = old category `/page/N/` URLs that now return 404; Page with redirect 4 = http/www/no-trailing-slash variants (single-hop redirects verified).
- Alternate page with proper canonical tag 322: examples checked (`/categories/air-climate/`, `/articles/best-dash-cams-under-100/`) report "Page is indexed" with self as Google-selected canonical. Treat as stale until the recrawl lands.
- Discovered (2,983) / Crawled-not-indexed (806): old product URLs; the 3,850 uncurated products are now noindex and the sitemap is 368 URLs. Google must recrawl before the report clears; no action beyond waiting and day-7 re-check.
- Fixed 25 December: the 17 December roundup linked to a removed ONN TVR3 product page (404) in the copy and pick card; link removed. Category page size raised 24 → 30 so CarTech's 26 curated products all appear on the indexable category page (two CarPlay adapters were linked only from a noindex `/page/2/`). Internal links from indexable pages now resolve (only the Cloudflare email-protection artifact remains).
- Requested indexing in GSC for `/data/`, `/gifts/under-50/`, `/gifts/under-100/`, `/gifts/under-250/` (new or discovered-not-indexed). `/gifts/`, `/`, `/authors/editorial-team/`, `/articles/best-massage-guns-under-50/` and `/categories/air-climate/` inspected as indexed; a sampled curated product was still unknown to Google, so the new sitemap needs Google to re-read it.

## 25 December Bing audit and fixes

- Bing Webmaster Tools has dealproven.com verified. Bing reports 0 clicks/impressions (17–22 Dec) and Site Explorer showed no indexed URLs. Bingbot fetch tests return 200; robots.txt has 0 errors; Block URLs is empty.
- URL Inspection reported `/` and `/articles/best-massage-guns-under-50/` as "Discovered but not crawled" since 17 Dec, and a sampled product as "Not discovered". Live URL tests returned "URL can be indexed by Bing". Cloudflare analytics shows Bingbot is actually fetching: 62 requests 17–24 Dec, including `/`, the massage-gun guide, the sampled product and both sitemaps on 24 Dec UTC, all 200 (CSS/fonts also fetched). BWT's index status lags; no access block.
- The Live URL test flagged 11 images without alt text on the homepage. Added descriptive alt text across home, guides, categories, article and product galleries. All 4,267 built pages now have non-empty alt on every `<img>`; Bing's re-test reports "No SEO/GEO issues found" on home, guide and product pages.
- Sitemap: Bing had `sitemap-index.xml` from 17 Dec, last crawled 23 Dec, "Success", 4.2K URLs (old sitemap). On 25 Dec (BWT shows 24 Dec PT) both `sitemap-index.xml` and `sitemap-0.xml` were submitted; sitemap-0 is "Processing" and the BWT counts still show the old 4.2K until it re-reads. IndexNow history shows 65.3K submissions since 17 Dec from the old 4,296-URL sitemap; since curation each deploy submits 368 URLs (latest deploy: 368 → HTTP 200).
- URL Submission: submitted 100 updated URLs (all 75 non-product pages + 25 curated products) on 25 Dec; BWT daily quota is 100 and is now 0 until reset. Request indexing is blocked by the same quota; submit the remaining 268 product URLs when quota resets. Site Scan quota is 0 pages so it was not run.
- Recheck Bing URL Inspection, Sitemaps and Site Explorer in 3–7 days.

## 28 December update

- GSC Page indexing now updated through 25 Dec: Indexed **2.5K** (was 1.44K); not indexed 5.6K: Blocked by robots.txt 2,422, Alternate page with proper canonical tag 336, Excluded by noindex 118, Not found (404) 98, Page with redirect 68, Discovered – currently not indexed 2,555, Crawled – currently not indexed **4** (was 806). Noindex/404 examples inspected were expected uncurated or removed product URLs.
- Bing sitemap re-read: `sitemap-index.xml` last crawl 26 Dec, Success, 369 URLs; `sitemap-0.xml` last crawl 24 Dec, Success, 368 URLs. BWT lists both, so its "Total URLs discovered" double-counts; the live sitemap is now 361 URLs (75 non-product + 286 products, after catalogue changes on 27 Dec).
- Bing URL Submission: 100 more product URLs submitted on 28 Dec. 218 unique URLs are now submitted (75/75 non-product pages, 120 live products, 23 URLs no longer live); **165 live products remain unsent**. The daily quota is 100 and resets at 00:00 UTC.
- Bing URL Submission batch 2 (28 Dec, 00:05 UTC automation): 100 unsent live product URLs submitted; BWT list now shows 318 URLs (100 added today), quota 0 until 00:00 UTC 29 Dec; **65 live products remain unsent**. Batch 3 automation is scheduled for 29 Dec 00:05 UTC.
- Bing URL Submission batch 3 (29 Dec, 00:05 UTC automation): the remaining **69** unsent live product URLs submitted (includes 4 new curated products), BWT confirmed “Success: 69 URLs submitted”; BWT list now **387 URLs** (69 added today), quota 31 left. All **365 live sitemap URLs** (290 products + 75 non-product pages) are now submitted; **0 unsent live products**.
- Bing index: `site:dealproven.com` still returns no results (28 Dec); Site Explorer "No data available"; URL Inspection for `/` still shows "Discovered but not crawled" despite crawled sitemaps. Cloudflare logs show Bingbot requests on 24–27 Dec for `/`, the massage-gun guide, robots.txt and both sitemaps (mostly 200; some 301/304). No access block identified.
- IndexNow continues on every deploy with the current sitemap (361 URLs at the latest deploy on 27 Dec); scheduled syncs deployed several times on 26–27 Dec.

## 28 December content and CTR build (deployed)

- GSC export for the 28-day view (data 16–26 Dec): **768 impressions, 4 clicks, 0.5% CTR, average position 14.6**; 129 queries and 163 pages with impressions. Links report: **0 external links**, 64,137 internal links. Queries CSV and Pages CSV saved in the 28 Dec export.
- Quick-win targets: massage-gun guide 94 impressions / 0 clicks (pos 10.7); coffee-makers 75 / 0 (12.8); smart-speakers-vs-displays 71 / 0 (10.2); mini-projectors 66 / 0 (10.2); e-readers 52 / 1 (8.7); how-to-spot-a-real-deal 17 / 0 (5.4); coffee-grinders 10 / 0 (8.2); mechanical-keyboards 14 / 0 (9.1).
- Deployed commit `6c4b179` (deployment `0bcf3722`, run `52278759469`): titles/metas rewritten for e-readers, massage guns, coffee makers, projectors, air fryers, how-to-spot-a-deal, mechanical keyboards, smart bulbs, coffee grinders, plus basic-guide metadata; air-fryer quick question now targets “cooking in small spaces”.
- Eight basic guides upgraded to the structured format with quick answers, comparisons where relevant, FAQ and accurate picks: desk gadgets (lamp, USB-C hub, monitor light bar), blenders (1800W countertop + two portable), USB-C chargers (existing), electric shavers (foil, wet/dry, budget rechargeable), coffee grinders (existing), plus no-product explainers for air purifiers, seller ratings and robot-vacuum maintenance.
- Curation: allowlist **299 IDs, 290 live** (4 new guide-picked blenders/shavers); sitemap now **365 URLs** (290 products). IndexNow submitted 365 URLs (HTTP 200).
- Internal links/schema: homepage “Top guides” pills; product pages now show “Featured in” guide links; `ItemList` schema on comparison guides; `Dataset` schema on `/data/`; downloadable CSV (`/data/aliexpress-discount-study-2026-12-17.csv`) and chart SVG (`/data/verified-drop-rate-by-discount.svg`).
- Live checks: 365 sitemap pages 200; all 382 internal link paths resolve; 65 tests pass; 4,418 pages built. `astro check` still reports the 3 pre-existing category image type errors.

## 29 December Page indexing browser audit

- GSC Page indexing still shows **Last update 12/25/26** (not refreshed since the crawl): Indexed 2.5K; Not indexed 5.6K — Blocked by robots.txt 2,422, Alternate page with canonical 336, Excluded by noindex 118, Not found (404) 98, Page with redirect 68, Discovered – currently not indexed 2,555, Crawled – currently not indexed 4. Sitemaps: last read 27 Dec, Success, **365 discovered pages**.
- Browser drilldown audit: Blocked by robots.txt (1,000 shown) = 986 `/go/` links + 14 category `?sort=` URLs (both intentionally disallowed). Alternate canonical (336) = all `www.dealproven.com` URLs (now 301 to apex). Page with redirect (68) = 65 www URLs + `http://dealproven.com/` + 2 no-slash product URLs (expected single-hop redirects). Excluded by noindex = uncurated product URLs + old category pagination and old `/special-offers/page/N/` pages. Crawled – not indexed (4) = one no-slash product URL (now 308), `/categories/toys-hobby/`, and `www` + apex `/rss.xml` (feed, not an HTML page).
- Not found (404): 98 product URLs; all but one map to removed/uncurated listings, not current sitemap products. The only live-product match was the Anbernic RG40XX H slug rename. From a wider old-URL export, 17 renamed product slugs were found whose current product pages are live. **Deployed commit `f363e38` (deployment `583dff58`): 18 old→new product 301 redirects (36 rules); all 38 `_redirects` rules verified live (301/308 to the expected target).**
- GSC Request Indexing (9 accepted before the daily quota): `/categories/cleaning-organization/`, `/categories/toys-hobby/`, the two new curated blender product URLs, both new shaver products (already indexed), `best-e-readers-under-150`, `best-massage-guns-under-50`, `coffee-makers-under-100`. `best-mini-projectors-under-150` then returned “Quota Exceeded” (daily limit reached).
- Remaining 404s are removed listings and are intentionally left as 404. Recheck the 404/redirect/noindex buckets after Google refreshes the report; the 18 redirects cover all avoidable renamed-product 404s found.

## 30 December clicks and impressions

- GSC Performance export (28-day view, data through 28 Dec): **770 impressions, 4 clicks, 0.5% CTR, average position 14.5**; 130 queries and 163 pages with impressions. Links report still shows **0 external links**, 64,137 internal links.
- **Daily chart:** 758 of the 770 impressions and all 4 clicks happened **16–22 Dec**; **23–28 Dec produced 12 impressions and 0 clicks** (3, 5, 1, 1, 2, 0 per day). This is an impressions collapse, not a click-tracking failure or a pure snippet-CTR problem.
- Countries: United States 385 impressions / 0 clicks / position 17.95; Canada 36 / 2 / 11.92; Ukraine 12 / 1 / 8.92; Israel 5 / 1 / 13.8. Devices: Desktop 451 / 3 / 16.98; Mobile 314 / 1 / 10.97. Search appearance: Product snippets 149 / 2 / 1.34% / 10.87.
- `npm run clicks:report` (last 7 days): **2 accepted clicks**, both the 24 Dec synthetic verification clicks on `/products/demo/` (`product-inline`, LK). D1 `clicks` fallback = 0. Real affiliate clicks = **0**.
- Googlebot crawl logs 23–30 Dec show continued crawling (1,416 requests on 29 Dec, mostly 200); no access block, no manual actions or security issues; Product snippets 16 valid / 0 invalid; Breadcrumbs 34 valid.
- Diagnosis: pages are indexed and crawlable, but Google shows them mostly on page 2+ (avg position 14.5; US 17.95), with near-zero new impressions since 22 Dec. The main constraints are **authority (0 external links)** and ranking visibility on a very new domain — not on-page affiliate placement.
- Next levers: earn real links and referrals from the `/data/` study (CSV + SVG, 5–10 personalized pitches/week), publish/upgrade high-intent guides and accurate product pages, refresh `/data/` monthly, and use Pinterest/community/newsletter distribution. Judge the 28 Dec title/meta changes only after impressions return (14-day window). Do not buy links, mass-generate AI guides or invent ratings.
- Deployed 30 Dec content build (`a538fce`, see git log): 3 new high-intent guides (`best-small-soundbars`, `best-4k-8mp-poe-ip-cameras`, `best-wireless-carplay-adapters`), FAQ additions on air fryers, Alexa bulbs, dash cams and e-readers, and data-driven price context plus category checks on product pages; sitemap 368 URLs, 4,421 pages built.

## 30 December internal linking and indexing audit

- Live sitemap: **366 URLs**, 0 duplicates; all 200, indexable, self-canonical, unique title/description/H1; 0 noindex URLs in sitemap.
- Live internal links: **383 unique internal paths** from sitemap pages; **0 broken (non-200), 0 redirects, 0 orphan indexable pages**. All 366 indexable pages are reachable from the homepage within 2 clicks (depth: 1 root, 91 at depth 1, 274 at depth 2). The 18 noindex-linked paths are intentional pagination (`/products/page/*`, `/price-drops/page/*`, `/special-offers/page/*`) plus `/cart/`.
- GSC Page indexing report is still dated 25 Dec (counts not refreshed): Not indexed 5.6K — Blocked robots 2,422 (`/go/` and `?sort=`), Alternate canonical 336 (all www URLs), Excluded noindex 118 (uncurated products and old pagination), 404 98 (removed/renamed products; 18 renamed slugs already 301-redirected), Redirect 68 (www/http/no-slash), Discovered 2,555 (mostly legacy URLs), Crawled-not-indexed 4. Enhancements clean: Product snippets 16 valid / 0 invalid, Merchant listings 16 / 0, Breadcrumbs 35 / 0, HTTPS 80 / 0.
- Actions: resubmitted `sitemap-index.xml` in GSC (success); Request Indexing accepted for the 3 new guides, `/categories/cleaning-organization/`, `/categories/toys-hobby/`, the new blender product page and `best-mini-projectors-under-150`. Confirmed cleaning-organization, toys-hobby and the blender product are now indexed. Added 5 contextual cross-links across the soundbar, security-camera and CarPlay/dash-cam guide clusters.

## 31 December day-7 re-export

Compared with the 24 Dec baseline (758 impressions, 4 clicks, 836/4,296 submitted indexed, 2,983 discovered-not-indexed, 806 crawled-not-indexed):

- **Performance (28-day export, data 16–29 Dec):** **775 impressions, 4 clicks, 0.5% CTR, average position 14.6**; 133 queries, 164 pages with impressions. Daily impressions peaked at 215 on 21 Dec, then collapsed: 3 (23 Dec), 5 (24 Dec), 1 (25 Dec), 1 (26 Dec), 2 (27 Dec), 0 (28 Dec), 5 (29 Dec). All 4 clicks occurred 20–21 Dec. Top pages unchanged: massage-guns 94/0 (pos 10.7), coffee-makers 75/0 (12.8), smart-speakers-vs-displays 71/0 (10.2), mini-projectors 66/0 (10.2), e-readers 52/1 (8.7). Product snippets 149 impressions / 2 clicks / 1.34% (pos 10.87). US: 387 impressions / 0 clicks / pos 18.14; Canada: 36 / 2 / 5.56%.
- **Performance (last 7 days, 23–29 Dec):** **0 clicks, 17 impressions, 0% CTR, average position 27.4**, 7 queries (max 2 impressions each).
- **Page indexing (last update 28 Dec):** Indexed **2.45K**, Not indexed **3.71K** (was 5.6K on 25 Dec). Blocked by robots.txt 2,428 (baseline 887; `/go/` + `?sort=`), Excluded by noindex **479** (baseline 48; uncurated products now crawled and noindexed), Alternate canonical 398 (`www` URLs, now 301), 404 195 (removed/renamed products; 18 renamed slugs redirected), Redirect 76 (expected www/http/no-slash), **Discovered-not-indexed 101** (baseline 2,983), **Crawled-not-indexed 29** (baseline 806). Sitemaps: last read **30 Dec**, Success, **367 discovered pages** (baseline 4,296 submitted).
- **Are curated URLs being indexed? Partially, yes.** Of the 101 discovered-not-indexed URLs, **93 are current sitemap URLs** (7 categories + 86 curated products) and 8 are old renamed product URLs; of the 29 crawled-not-indexed, **10 are current curated products** and 17 recently retired listings. New guides `best-small-soundbars` and `best-4k-8mp-poe-ip-cameras`, plus `/categories/cleaning-organization/`, `/categories/toys-hobby/` and the new blender product page were confirmed indexed by URL Inspection (after Dec 29–30 Request Indexing). The 2.45K indexed total includes legacy pages, so the exact curated share is not available without the GSC API; Google is still working through the 367-URL sitemap.
- **Manual actions / Security issues:** No issues detected (checked 31 Dec). **Enhancements (last checked 30 Dec):** Product snippets 16 valid / 0 invalid, Merchant listings 16 / 0, Breadcrumbs 35 / 0, HTTPS 80 / 0. Browser detached before today's enhancement recheck.
- **Bing:** HTTP `site:dealproven.com` returned unrelated Chrome results with 0 dealproven URLs (inconclusive bot response); last authoritative browser check on 28 Dec was "There are no results for site:dealproven.com". Browser detached before today's Bing browser recheck.
- **`npm run clicks:report`:** 2 accepted clicks in the last 7 days — both the 24 Dec synthetic verification clicks on `/products/demo/` (`product-inline`, LK); D1 fallback 0; real clicks **0**.
- **Assessment:** legacy-index cleanup is working (discovered 2,983 → 101, noindex 48 → 479, sitemap 367 Success), but impressions have not recovered since 22 Dec and there are still 0 external links. Ranking visibility/authority, not technical indexing, is the remaining click bottleneck. Day-14 re-export remains scheduled for 7 Jan 2027.

## 1 January 2027 content expansion (autocomplete-led)

- Pulled live Google Autocomplete suggestions for the weak and zero-click guide clusters; added **22 FAQs** to the air-fryer (10 total), smart-bulb (11), soundbar (7), small-soundbar (8), PoE camera (7), dash-cam (9), projector (7) and e-reader (9) guides using the actual query variants (e.g. tiny kitchen / smallest air fryer, Alexa bulbs without a hub / not responding, small soundbar for bedroom TV / PC / 32-inch TV, front-and-rear dash cam, PoE without NVR, non-Kindle e-readers, bedroom projector).
- Removed stale hard-coded prices from the projector, e-reader and coffee-maker copy and replaced them with pointers to the live tracked price/history on each product page; removed the fixed price range from the PoE guide meta description. Updated the modified guides' `date` to 2027-01-01 so `lastmod` and visible “Updated” dates are accurate.
- Live sitemap after the deploy: **365 URLs** (deploy export: 4,237 active products, 287 curated indexable); 4,421 pages built; 65/65 tests pass; IndexNow submitted 365 URLs (HTTP 200). Deployed commit `672ae16` → deployment `40adfaba`.

## Weekly checks

1. `npm run clicks:report` (or `node scripts/click-report.mjs --days=7`) — accepted clicks, placements, countries, recent referrers, D1 fallback count.
2. GSC → Performance → Export (last 7 or 28 days): impressions, clicks, CTR, average position, top pages and queries. Use page-level clicks, not query-level CTR (low-volume query rows are withheld).
3. GSC → Indexing → Pages → Export: indexed count, "Why pages aren't indexed" reasons, and submitted sitemap state. Track the 286 curated product URLs, not total indexed count; the total should drop as the 3,850 noindex pages leave.
4. Check `/go/` responses in Cloudflare analytics or the zone logs: 404 should dominate bot traffic; 302 should be small and accompanied by accepted AE clicks. D1 `clicks` should remain 0.
5. AliExpress affiliate dashboard: valid clicks and orders for tracking ID configured in sync. Compare with Analytics Engine accepted clicks; discrepancies point to in-app browser or affiliate-side filtering, not to inflate the site metric.
6. Bing Webmaster Tools: Site Explorer, URL Inspection, sitemaps and IndexNow. URL Submission quota is 100/day (resets 00:00 UTC); calculate unsent live URLs from `sitemap-0.xml` minus the Submitted URLs export and submit the next batch after reset.

Day-7 and day-14 GSC re-export reminders are scheduled for 31 December 2026 and 7 January 2027 (09:00 UTC). Re-run the GSC Performance and Page indexing exports then, update this file, and compare against the 24 December baseline.

## Targets and guardrails

| Metric | Baseline | Check | Direction |
|---|---|---|---|
| Curated product URLs indexed | 836/4,296 submitted (19.5%) | Day 14 and 28 | ≥60–70% of the 286 curated URLs indexed |
| "Discovered – currently not indexed" for curated URLs | 2,983 in old sitemap | Day 14 | Near zero for the 361-URL sitemap |
| "Crawled – currently not indexed" | 806 known (299 submitted) | Day 14 | <10% of submitted |
| Organic clicks / week | 4 clicks in 7 days | Day 14 and 28 | Trend up from guide snippet changes; no hard target on a 7-day-old domain |
| Guide CTR on top 8 guides | 1 click / 411 impressions (0.24%) | Day 28 | ≥1–2% at positions 1–10; impressions may move first |
| Accepted `/go/` clicks | 2 synthetic, 0 real at baseline | Weekly | Real clicks grow with organic traffic; no bot-shaped bursts |
| D1 `clicks` fallback rows | 0 after purge | Weekly | Keep at 0 |
| Product snippet errors | Unknown | Weekly | Zero errors; price/availability match page |

## Interpretation rules

- Raw Cloudflare request counts and legacy D1 click totals are not demand metrics. They were dominated by crawlers and click bots.
- Search Console data lags 2–3 days. Do not judge the 24 December re-crawl, metadata or indexing changes before 7–14 days of fresh impressions.
- The 25 guides produced ~72% of impressions; product pages produced ~21% with almost no clicks. Prioritise guide CTR and indexation of curated products over adding pages.
- Identity signals cannot be faked: a real named author/reviewer biography should only be added if a real person supplies their name, background and review responsibility.
