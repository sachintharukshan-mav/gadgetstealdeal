# DealProven

An Astro storefront for AliExpress affiliate deals, built to match the layout and visual system of `gadgetsteal.com` while using original branding and content.

> Rebranded to **DealProven**. The Cloudflare project, D1 database and GitHub repository intentionally retain their existing `gadgetstealdeal` identifiers so deployments and automation keep working.

## Current status

- Live preview: **https://gadgetstealdeal.pages.dev**
- **3,100+ real AliExpress products** in the live catalogue (3,132 active rows in D1 and 473 verified drops at the time of writing)
- **3,900+ static pages** built from the live catalogue (3,933 sitemap URLs)
- **24 categories**, led by Car & Auto Gadgets (499), Gaming & Controllers (247), TV & Audio (229), Kitchen Gadgets (228), Home Office & Desk (188), Baby & Kids (171), Smart Home & Lighting (165), Smart Speakers & Displays (157), Toys & Hobby (128), Cleaning & Organization (125), Air Purifiers & Climate (98) and Personal Care & Grooming (98)
- **Real price tracking**: D1 stores every price check; the catalogue carries lowest-ever, 30-day low, tracked average, previous price and last-drop fields
- **Honest drop labels**: `Lowest we've seen` only after 7 days / 4 checks; `Good price` at 10% below the tracked average or within 3% of the 30-day low; `Dropped [date]` only at 3%+ and $2+ below the previous tracked price, with the original baseline preserved
- **`/price-drops`** page: the 100 largest verified drops from the last 30 days, with previous price, current price and drop percentage
- **Product page “Why it's a deal”**: previous tracked price and date, lowest tracked price, tracked average, and the caveat that the seller's list price is not necessarily a price it sold at
- **12 full feature buying guides** with unique content, quick answers, key takeaways, comparison tables, pros/cons, live product picks and FAQ schema
- **"Hottest selling right now"** homepage section, ranked by AliExpress recent order volume with one product per category
- **`/best-sellers`** page: top 100 by orders, category filters, rank badges and an ItemList schema
- "Today's top deals" ranks by verified drop + popularity; "Top Picks" ranks by popularity
- Popular buying guides grid is now 3 columns and 18 cards, with the 12 feature guides first
- **Multi-currency display**: USD base, with EUR/GBP/CAD/AUD/INR/BRL/JPY estimates and a header selector; schema and saved alerts stay in USD
- **Canonical and sitemap URLs use trailing slashes**, matching the URLs Cloudflare Pages serves
- **Editorial Team author page**, **editorial policy**, and **`llms.txt`** for AEO/E-E-A-T
- Home, category, product, search, all-products, special-offers, brands, articles, cart and account UI
- Cloudflare Pages Functions for affiliate redirects, newsletter and contact
- `/go/:id` verified against the production D1 database
- Newsletter submission verified end-to-end
- D1 schema and taxonomy seed applied
- AliExpress Affiliate API sync validated across 24 collections
- Catalogue enforces a **90% positive product-evaluation floor**, image-based dedupe, per-category caps and accessory exclusions
- Category pages use live order counts and seller scores (not invented review counts)
- Shared `/data/catalog.json` powers search, cart and account instead of inlining the catalogue into each page

### Still pending

- Custom domain `dealproven.com` is not registered yet
- R2 is not enabled on the account; product images currently use AliExpress hotlinks
- **GitHub Actions is connected**: [sachintharukshan-mav/gadgetstealdeal](https://github.com/sachintharukshan-mav/gadgetstealdeal) runs the sync, D1 export, build and deploy every 6 hours
- Clerk keys are missing, so account login/saved deals/alerts are dormant
- Resend keys are missing, so newsletter/contact only write to D1
- Air Fryers is still thin (9 products) because the affiliate feed for that keyword is dominated by liners and accessories; the current set is quality-filtered rather than padded
- “Lowest we've seen” / “Good price” labels will start appearing after 7 days of scheduled price history; until then the UI shows “Checked”

## Stack

- Astro 7 + Tailwind CSS 4
- Cloudflare Pages + Pages Functions
- Cloudflare D1 (R2 mirroring is planned; not enabled yet)
- GitHub Actions for the 6-hour AliExpress sync
- Resend (newsletter/contact), Clerk (accounts - keys still required)
- Decap CMS + GitHub for guides (next step)

## Local development

```bash
npm install
node scripts/export-catalog.mjs   # requires CF_* values in .env
npm run dev
```

`src/data/catalog.json` is generated from the active D1 rows and is not committed.
The 6-hour workflow regenerates it before every build.

The site runs at `http://127.0.0.1:4321`.

Build and validation:

```bash
npm run check
node --test scripts/lib/price-metrics.test.mjs scripts/lib/sync-plan.test.mjs scripts/lib/form-handlers.test.mjs
npm run build
```

Screenshots (requires Google Chrome):

```bash
npm run screenshot
node scripts/screenshot-pages.mjs
```

## Cloudflare setup

1. Create a Cloudflare account and add `dealproven.com`.
2. Create a Pages project connected to this repository.
   - Build command: `npm run build`
   - Output directory: `dist`
3. Create a D1 database named `gadgetstealdeal`. R2 image mirroring is optional and not enabled yet.
4. Put the D1 database ID into `wrangler.toml`.
5. Apply the schema and seed remotely:

```bash
npx wrangler d1 execute gadgetstealdeal --remote --file=db/schema.sql
npx wrangler d1 execute gadgetstealdeal --remote --file=db/seed.sql
```

6. Bind D1 as `DB` in the Pages project settings (or use `wrangler.toml`).
7. Add the custom domain `dealproven.com` and `www`.

### Deploying a large build

The site builds 3,400+ pages. Wrangler 4.170 groups Pages asset uploads into 40 MB requests, which Cloudflare intermittently rejects on large sites. Deploy with:

```bash
npm run deploy
```

`scripts/patch-wrangler-upload.mjs` switches the uploader to 1 MB / 40-file requests, serial uploads and persistent retries. A fresh `npm install` resets the patch; the script applies it again automatically.

### Routes

`public/_routes.json` sends only these paths to Pages Functions:

- `/go/*` â€” affiliate redirect
- `/api/*` â€” newsletter, contact and account endpoints

Static pages and images bypass Functions, so they do not consume the 100k Workers requests/day free allowance.

### Catalogue curation

`src/data/curated-products.json` is the single indexable allowlist (currently under 300 product IDs). The pipeline uses it everywhere:

- `scripts/export-catalog.mjs` and `scripts/fetch-catalog.mjs` add an `indexable` flag to each product row by ID.
- `src/pages/products/[slug].astro` renders non-curated products with `noindex, follow`; `astro.config.mjs` keeps only curated product URLs in the sitemap and uses price-change dates for `lastmod`.
- Home, category, product-list, price-drop, special-offer, best-seller, brand and gift listings all read `curatedProducts` so non-indexable pages have no internal links.
- `scripts/sync-aliexpress.mjs` refreshes the allowlisted IDs through `aliexpress.affiliate.productdetail.get` (20 IDs per request, 1.2s spacing) on every sync run, even when keyword discovery misses them.

The list combines active GSC-showing products, editorial picks and links, and the top seven products per category ranked by drop signal, price history, orders and evaluation. Update it by ID; slugs are refreshed from the exported catalogue.

## AliExpress sync

Create an app on the AliExpress Open Platform (Affiliate API) and copy:

- App Key
- App Secret
- Tracking ID

The 6-hour job (`.github/workflows/sync.yml`) needs these GitHub Actions secrets, which are already set on the repo:

- `ALIEXPRESS_APP_KEY`
- `ALIEXPRESS_APP_SECRET`
- `ALIEXPRESS_TRACKING_ID`
- `CF_ACCOUNT_ID`
- `CF_D1_DATABASE_ID`
- `CF_API_TOKEN` (D1 edit + Pages deploy)

The workflow checks once an hour whether the six-hour sync is due; skipped checks do not
install dependencies, call AliExpress or deploy. This mitigates delayed/dropped GitHub
scheduled runs without multiplying API usage. Each due run queries AliExpress, upserts
prices and history into D1, exports the active catalogue to `src/data/catalog.json`,
builds the static site and deploys it to Pages. Trigger it manually from the Actions tab
with `workflow_dispatch`; manual runs always bypass the due check.

### D1 write budget

D1's free tier caps daily row writes. Each row write also maintains every index, so the
sync keeps its footprint small:

- **One full refresh per UTC day** (tracked in `settings.last_full_sync`) rewrites every
  product, refreshes `last_checked_at` and records one history point per product.
- Other due runs only write products whose price changed.
- Products absent from fresh discovery results for more than seven days are retired;
  anything seen in the current API run is protected. Retirements trigger a deploy even
  when no prices changed. Set `STALE_PRODUCT_DAYS` to adjust the conservative grace period.
- Unused indexes were dropped in `db/trim-indexes.sql`; only category, status and the
  price-history index remain.

If a run still hits the quota, it fails before the export/build/deploy steps, so a
half-updated sync is never published.

Run locally without writing to D1:

```bash
node scripts/sync-aliexpress.mjs --dry
```

This queries the API, filters/deduplicates the results and writes `catalog.json` without touching D1. Useful variants:

```bash
# Test one category, one result page
node scripts/sync-aliexpress.mjs --dry --pages=1 --collection=coffee-makers

# Import an existing catalog.json into D1 without querying AliExpress again
node scripts/sync-aliexpress.mjs --from-catalog

# Add a new collection without dropping the existing catalogue
node scripts/sync-aliexpress.mjs --dry --pages=4 --merge --collection=gaming

# Audit pass rates and rejection reasons for every category
node scripts/sync-aliexpress.mjs --audit

# Test candidate keywords against one category's filter before committing
node scripts/sync-aliexpress.mjs --collection=air-fryers --probe="air fryer 5l|air fryer 6l|digital air fryer"
```

Local `.env` files may use either the `ALIEXPRESS_*` names or the shorter `AE_APP_KEY` / `AE_APP_SECRET` / `AE_TRACKING_ID` aliases. The GitHub workflow performs an hourly due-check and runs the six-hour D1/export/build/deploy cycle only when needed. R2 is not used.

## Newsletter and contact

Create a Resend account and verify the sending domain. Add these Pages environment variables:

- `RESEND_API_KEY`
- `NEWSLETTER_FROM` (e.g. `DealProven <newsletter@dealproven.com>`)
- `CONTACT_TO`
- `CONTACT_FROM`
- `TURNSTILE_SECRET_KEY` and `PUBLIC_TURNSTILE_SITE_KEY` (the public key is embedded at build time; the Turnstile script lazy-loads when a form nears the viewport or is focused)

Newsletter signup reports success only after the pending subscriber is stored and Resend accepts the confirmation email. Confirmation links are idempotent, and `/api/newsletter/unsubscribe?token=...` supports GET and one-click POST unsubscription. Contact reports success only when the message is stored in D1 or delivered by Resend; total storage/delivery failure shows an error instead.

## Accounts

Clerk is wired in conditionally:

- Set `PUBLIC_CLERK_PUBLISHABLE_KEY` and `PUBLIC_ENABLE_ACCOUNTS=true` in the Pages/GitHub build environment. Account links and forms stay hidden unless both are present; without them, login/register/reset URLs show an upfront unavailable message and `/account` is only a local saved-deals list. When enabled, the login and registration pages mount Clerk's sign-in/sign-up UI with the site's orange/navy theme.
- Set `CLERK_SECRET_KEY` in Pages Functions. The `/api/me`, `/api/saved` and `/api/alerts` endpoints verify the Clerk session and write to D1.
- The account page loads Clerk client-side, merges local saved deals into the account, and reads saved deals/alerts from D1.
- Without a publishable key, the custom fallback forms remain visible and show a setup message on submit. This is intentional so the preview never pretends to authenticate.

Still required for a complete account launch:

- Configure the Clerk application domain/proxy and allowed origins.
- Add account deletion (Clerk user delete + D1 cascade).
- Test the Clerk flows with real keys on the Pages preview.

The weekly alert digest lives in `.github/workflows/alerts.yml`. It uses `scripts/send-alerts.mjs`, reads `price_alerts` joined to `profiles`/`products`, and sends through Resend. Add `RESEND_API_KEY` and `ALERTS_FROM` as GitHub secrets.

## Content

- `src/data/site.ts` â€” fixture products, categories, guides, FAQ, footer.
- `src/data/articles.ts` â€” guide sections and product picks.
- `src/pages` â€” routes.
- `db/schema.sql` â€” production data model.
- `db/seed.sql` â€” categories and brands.

The 18 guides are original sample copy; they are intentionally not copied from the reference site.

## Pixel QA

Reference measurements used during the build:

- Container: 1120 px outer / 1072 px content at â‰¥1024
- Header: 60 px desktop / 52 px mobile
- Ticker: 60 px desktop (two rows) / 30 px mobile
- Home hero: 354 px desktop / 264â€“278 px mobile
- Product card: ~254.5 Ã— 454 px at 1440; 174 px wide mobile
- Grid: 4 / 3 / 2 columns; gap 18 / 16 / 10â€“12
- Section padding: 40 px desktop / 32 px mobile
- Footer: navy, 4 columns, newsletter + wrong-price cards

Run the screenshot scripts and compare at 1440 and 390. The Astro dev toolbar is disabled in `astro.config.mjs`.

## To do before launch

- Register `dealproven.com` and attach it to the Pages project
- Complete Clerk account integration and saved/alerts APIs
- Add R2 image mirroring and WebP resizing to the sync job
- Add Decap CMS for guides/homepage curation
- Add price-alert digest job (weekly, Resend)
- Final legal review of affiliate disclosure and privacy pages


