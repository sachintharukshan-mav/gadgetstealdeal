# DealProven

An Astro affiliate deals site for AliExpress home, car, pet and tech gadgets, deployed on Cloudflare Pages. Prices come from our own D1 price history, not the seller's list-price banner.

The Cloudflare project, D1 database and GitHub repository retain the original `gadgetstealdeal` identifiers so deployments and automation keep working.

## Current status (24 December 2026)

- Live site: **https://dealproven.com** (production alias of `gadgetstealdeal` Cloudflare Pages project)
- Domain first registered 17 December 2026; the site is a new domain with no earned backlinks yet
- **4,136 active products** tracked in D1 (81k+ recorded price checks; 1,674 listings retired)
- **Curated indexable catalogue: 295 allowlisted IDs, 286 live** — 3,850 other active product pages render with `noindex, follow` and are excluded from sitemap and public listings
- **361 sitemap URLs**: 286 product pages, 24 category hubs, 25 guides, index and support pages
- **146 verified price drops** in the 30-day window (at the 24 December build)
- **25 buying guides**, including two longform data articles and 15 structured guides with quick answers, comparisons, pros/cons and FAQ schema
- Image delivery uses AliExpress CDN size variants (`220/300/640/960`) with `srcset`, lazy loading below the fold, and eager/fetch-priority for the LCP image on home, category and product pages; R2 mirroring is not enabled
- `/go/:id` accepts only browser navigations with the JavaScript-set `dp_visit` cookie and same-origin referrer; rejected traffic gets 404. Accepted clicks log to Analytics Engine dataset `gsd_clicks` (D1 fallback is off/empty).
- Cloudflare WAF rate limit on `/go/`: 5 requests per 10 seconds per IP/colo, 10 second block (zone rule, not stored in git)
- `www.dealproven.com` → apex is a Cloudflare account Bulk Redirect (`dealproven_www_redirects`); no edge middleware runs for HTML
- Turnstile widgets are static markup and lazy-load the Turnstile script when a form nears the viewport or is focused
- Account features (Clerk) are dormant: no Clerk keys are configured in production. Newsletter/contact have Resend and Turnstile secrets configured in Pages.

### Open follow-ups

- Reviewer credentials should only be added if a real person is appointed and consents; the current byline is the generic Editorial Team (no personal details published)
- Verify Bing Webmaster Tools with the Microsoft account and submit the sitemap (IndexNow is already submitting)
- Re-export GSC Performance and Page indexing at day 7 and day 14 (scheduled reminders noted in `docs/measurement.md`)
- Enable R2 (or another image mirror) if AliExpress hotlink risk becomes material; Clerk keys are not configured so accounts stay dormant
- Clerk account launch (including deletion flow) only if accounts/alerts become a priority
- Content growth: only expand guide/category coverage where GSC impressions justify it
- Distribution and link earning remain manual; see [`docs/distribution.md`](docs/distribution.md) for the outreach kit and pitch templates

## Docs and measurement

- [`docs/measurement.md`](docs/measurement.md) — GSC baseline, pre/post metrics, weekly checks and targets
- `npm run clicks:report` — accepted click totals by day, placement, country, product and recent referrer from Analytics Engine
- `npm test` — Node test suite for bot detection, curation, longform parsing and sync logic

Search Console / Bing Webmaster data is not fetched by code; export GSC Performance and Page indexing reports after 7–14 days and update the baseline.

## Stack

- Astro 7 + Tailwind CSS 4
- Cloudflare Pages Direct Upload + Pages Functions (`/go/*`, `/api/*`)
- Cloudflare D1 (`gadgetstealdeal` database, binding `DB`)
- Cloudflare Analytics Engine (`CLICK_EVENTS` → `gsd_clicks`)
- GitHub Actions for the AliExpress sync/build/deploy and weekly alerts
- Resend for newsletter/contact email; Clerk is wired conditionally but not active

## Local development

Requires Node 22+ (Node 24 used locally).

```bash
npm install
node scripts/export-catalog.mjs   # reads D1 using CF_* values in .env, writes src/data/catalog.json
npm run dev
```

Site runs at `http://127.0.0.1:4321`.

```bash
npm test
npm run build          # fetch rates/catalog, astro build, normalize internal links
npm run clicks:report  # accepted clicks from Analytics Engine
```

`src/data/catalog.json` and root `catalog.json` are generated and gitignored. A fresh checkout needs either `.env` credentials for `export-catalog` or a catalog snapshot.

Useful `.env` variable names (see `.env.example`): `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_API_TOKEN`, `ALIEXPRESS_APP_KEY` / `ALIEXPRESS_APP_SECRET` / `ALIEXPRESS_TRACKING_ID` (or `AE_*` aliases), `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `PUBLIC_TURNSTILE_SITE_KEY`, `GITHUB_TOKEN`.

## Cloudflare setup and deployment

1. Pages project `gadgetstealdeal` builds `dist` and serves `dealproven.com` + `www.dealproven.com`.
2. D1 database `gadgetstealdeal` (id in `wrangler.toml`) binds as `DB`.
3. `wrangler.toml` declares `CLICK_EVENTS` (`gsd_clicks`) Analytics Engine binding.
4. Production Pages env vars: `SITE_URL`, `MARKET_COUNTRY`, `MARKET_CURRENCY`, `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY` (plus any `NEWSLETTER_FROM`, `CONTACT_TO`, `CONTACT_FROM` already configured there).
5. `public/_routes.json` sends only `/go/*` and `/api/*` to Pages Functions. HTML, sitemaps, assets and data are static and do not consume Function requests.
6. `www` → apex is handled by the account Bulk Redirect list `dealproven_www_redirects` (source `www.dealproven.com/`, target `https://dealproven.com/`, 301, subpath + query preservation).
7. Cloudflare zone rate-limit rule covers `/go/`; the code gate in `functions/go/[id].ts` + `functions/_bots.mjs` enforces the cookie/referrer/header checks.

### Deploying

GitHub Actions workflow `.github/workflows/sync.yml` is the normal deploy path. It runs hourly, checks whether the six-hour sync is due (`.env`/secrets provide D1 credentials), syncs AliExpress, exports D1 to `src/data/catalog.json`, builds and deploys, then submits the 361 sitemap URLs to IndexNow.

Manual deploy-only dispatch:

- GitHub → Actions → "Sync AliExpress catalog" → Run workflow → `deploy_only: true` (does not call AliExpress; exports current D1 catalog and deploys).
- Locally: `npm run deploy`. It applies `scripts/patch-wrangler-upload.mjs` (Pages asset uploader buckets at 4 MB / 60 files, concurrency 3, capped backoff, extra retries) because the default 40 MB buckets intermittently fail on this repository size. A local upload of the full build is slow on residential upload (~30 min observed); prefer the GitHub workflow.

## Catalogue curation

`src/data/curated-products.json` is the single indexable allowlist. Current rules:

- all active GSC-showing product pages (Dec 16–22 export: 99 live products)
- active editorially referenced products (guide picks and inline product links; 48)
- top 7 per category (24 categories covered) ranked by verified drop, history depth, orders and seller evaluation
- total 295 IDs; 286 live active at this baseline

How the flag flows:

- `scripts/lib/curation.mjs` parses the allowlist; `export-catalog.mjs` and `fetch-catalog.mjs` set `indexable` on every active product by ID.
- `src/data/site.ts` exposes `curatedProducts`; home, category, `/products`, `/price-drops`, `/special-offers`, `/best-sellers`, `/gifts`, `/brands`, related products and guide fallback picks list only curated products.
- `src/pages/products/[slug].astro` still builds every active product page; non-curated pages carry `noindex, follow`.
- `astro.config.mjs` sitemap filter includes only curated product slugs and uses `lastPriceChangeAt` (fallback first seen) for product/category `lastmod`.
- `scripts/export-catalog.mjs` writes product rows plus `lastPriceChangeAt`; `scripts/fetch-catalog.mjs` applies curation when a snapshot URL is configured.

To update the allowlist, edit IDs in `curated-products.json`; slugs are informational and refreshed from the exported catalogue. Validate with `node --test scripts/lib/curation.test.mjs`.

## AliExpress sync

Create an AliExpress Affiliate app and set these GitHub Actions secrets (already configured):

- `ALIEXPRESS_APP_KEY`, `ALIEXPRESS_APP_SECRET`, `ALIEXPRESS_TRACKING_ID`
- `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_API_TOKEN` (D1 + Pages deploy)

Each due run (`scripts/sync-aliexpress.mjs --pages=6 --merge`):

1. Queries keyword collections through `aliexpress.affiliate.product.query`.
2. Refreshes the curated allowlist through `aliexpress.affiliate.productdetail.get` (20 IDs per request, 1.2s spacing, retries on API rate limit), so curated products do not depend on keyword discovery.
3. Applies filters, dedupe and category caps, then restores curated products that caps or dedupe would drop.
4. Updates D1 products and price history and retires stale/unseen listings.

D1 free-tier write budget:

- One full write per UTC day (`settings.last_full_sync`) refreshes every discovered product, updates `last_checked_at` and records one history point.
- Other due runs write only products whose price changed.
- Products unseen for more than seven days are retired (set `STALE_PRODUCT_DAYS` to adjust). Unused indexes were removed in `db/trim-indexes.sql`.

Useful variants:

```bash
node scripts/sync-aliexpress.mjs --dry --pages=1 --collection=coffee-makers  # no D1 writes
node scripts/sync-aliexpress.mjs --curated-only                               # probe allowlist refresh, no D1 writes
node scripts/sync-aliexpress.mjs --from-catalog                               # import root catalog.json
node scripts/sync-aliexpress.mjs --audit                                      # pass-rate audit, no writes
node scripts/sync-aliexpress.mjs --collection=air-fryers --probe="air fryer 5l|digital air fryer"
```

Note: `--curated-only` probe on 24 Dec mapped 278 of 295 allowlisted IDs; the remainder were unavailable/unreturned by the product-detail endpoint at that time. They stay in the allowlist and are retired by the normal stale rule if they do not reappear.

## Click protection and measurement

- `functions/_bots.mjs`: UA/crawler regex + Fetch Metadata checks + `dp_visit` cookie (set by `BaseLayout` inline JS) + same-origin referrer. Fails return `404` with `no-store`.
- Accepted clicks write one Analytics Engine data point (`blob1` product id, `blob2` placement, `blob3` campaign, `blob4` country, `blob5` referrer, `blob6` category; `double1` 1; `index1` product id). If the binding is unavailable the handler falls back to D1 `clicks`.
- Legacy bot rows (45,757 rows, 4–24 Dec) archived to `clicks_archive_2026_12_24`; `clicks` held 0 rows at baseline.
- `scripts/click-report.mjs` queries Analytics Engine SQL and reports accepted clicks (plus D1 fallback count). The AE SQL endpoint does not support `uniq()`; use `count(DISTINCT …)`.
- `/go/` stays `Disallow` in `robots.txt`; 887 GSC "Blocked by robots.txt" rows were those affiliate URLs and are benign.
- Referrer policy is `strict-origin-when-cross-origin` in both `public/_headers` and the BaseLayout meta tag; affiliate links use `rel="nofollow sponsored"`.

## Search Console findings that drove the structure

Baseline details are in [`docs/measurement.md`](docs/measurement.md). Headline points:

- Before pruning: indexed 1.44K; submitted 836/4,296 (19.5%); 2,983 discovered-not-crawled and 806 crawled-not-indexed.
- 72% of impressions came from 24 article pages; product pages produced 21% of impressions and 2 clicks from 108 pages (85 of them single-impression).
- Google was crawling and rendering normally; the problems were thin/duplicative catalogue scale, new-domain authority, click bots and delivery bloat.

## Trust and content pages

- `src/pages/editorial-policy.astro` — selection, data limits, pricing, AI assistance, affiliate disclosure, corrections
- `src/pages/authors/editorial-team.astro` — generic editorial desk profile and what the site does not claim
- `src/pages/about.astro` — who we are, what we offer, affiliate model
- `public/llms.txt` — machine-readable summary

Guides are drafted with AI assistance and reviewed by the Editorial Team; the site does not claim hands-on lab tests or invent review scores. The byline and author profile use the generic “Editorial Team” identity — no personal details are published. Add named reviewer credentials only if a real person is appointed and consents.
