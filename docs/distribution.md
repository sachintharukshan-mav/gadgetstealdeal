# Distribution and link-building kit

DealProven is a new domain (registered 17 December 2026). On-site fixes cannot replace earned links and distribution. Use the price-history studies as the story, not the affiliate pages.

## Assets

| Asset | URL | Best numbers |
|---|---|---|
| Data study | `/articles/aliexpress-discounts-vs-verified-drops/` | 4,112 active listings; 4,022 (97.8%) showed a discount; 571 (13.9%) had a verified drop vs our recorded price; median banner 52% vs median verified drop 8.3% ($3.87); first 13 days of tracking |
| Weekly verified drops | `/articles/verified-price-drops-17-december-2026/` | 11 verified drops; 70mai 4K dash cam at $54.99 (down 44.1%); OUKITEL P800 at $239.09; methodology and exclusions |
| Data & citation hub | `/data/` | Citable summary, methodology, press/editor contact, link to both studies |
| Study summary data | `/data/aliexpress-discount-study-2026-12-17.csv` | Downloadable CSV: catalogue totals, discount bands, price bands and badge overlap |
| Discount-band chart | `/data/verified-drop-rate-by-discount.svg` | Chart-ready SVG showing 50–59% off is 62.7% of listings but only 12.1% had a verified drop |
| Live tracker | `/price-drops/` | 146 verified drops in last 30 days (24 Dec build), paginated; updates with sync |
| Editorial desk | `/authors/editorial-team/` | Generic byline; how guides are researched, reviewed and corrected (no personal details) |

## Starter target list

Verify current coverage and the right contact before sending anything; do not mass-mail. The point is a relevant story, not a link request.

| Group | Example outlets to research | Angle |
|---|---|---|
| Consumer finance and shopping | NerdWallet, The Points Guy, Clark.com, ConsumerAffairs, MoneySavingExpert | What “50% off” actually means on AliExpress; how to check a deal |
| E-commerce and retail trade | Modern Retail, Retail Dive, Marketplace Pulse, EcommerceBytes, Digital Commerce 360 | Marketplace pricing and seller list-price behaviour, with the tracker as a case study |
| Consumer tech and home | Tom's Guide, Lifehacker, XDA Developers, Android Police, MakeUseOf, How-To Geek | Data-backed explainer on fake-looking AliExpress discounts and the product categories affected |
| Deal communities and newsletters | DealNews editorial, Slickdeals editorial, niche deal newsletters | Seasonal angle: which listings really dropped vs banner discounts |
| Communities (read rules first) | r/Aliexpress, r/Frugal, Hacker News, Indie Hackers, Product Hunt | The tracking build, methodology and open chart/CSV; not an affiliate link drop |

Search operators for building a longer sheet: `"AliExpress" "discount" site:news`, `"fake discount" ecommerce reporter`, `AliExpress price tracking`, `site:reddit.com/r/Aliexpress "discount"`.

## Angles that do not sound like an affiliate pitch

1. "97.8% of AliExpress listings show a discount, but only 13.9% actually dropped against tracked history" — consumer-finance / shopping / e-commerce data hook.
2. "Most 50%-off banners are not price cuts: 13 days of tracking 4,112 listings" — personal finance, consumer advocacy, marketplace sellers.
3. "A 79% drop on 5 days of history is why we do not headline every drop" — transparency in deal coverage; fits deal communities and newsletters.
4. Seasonal gift/deal roundups only when there is a real data update (new study edition, monthly), not a daily deal blast.

## Outreach workflow

1. Pick a fresh angle from the study (chart, stat, or correction).
2. Find 15–25 genuinely relevant targets: consumer-finance reporters covering e-commerce pricing, shopping/deal newsletters, home-tech YouTube channels/bloggers who explain how to evaluate AliExpress listings, founder/indie-business communities interested in the tracking build, and Reddit/forum deal communities where self-promotion rules allow method/data posts (never drop raw affiliate links in communities that prohibit them).
3. Send one short pitch with the key number, the methodology link, and a citation-ready quote. Do not ask for a link in the first email; offer the data.
4. Record every contact and outcome in a simple sheet (target, URL, angle, sent date, reply). No automated spam.
5. Publish follow-ups when the data is updated: monthly study edition, weekly roundup while at least 5 drops clear the bar. The study promises this cadence; keep it.

## Pitch template

- **Subject: Data: 97.8% of AliExpress listings showed a discount, only 13.9% had a real drop**

Hi [name],

I track prices on 4,112 AliExpress home-tech listings. In the first 13 days of tracking, 4,022 listings (97.8%) showed a list-price discount, but only 571 (13.9%) were below the previous price I had actually recorded for that listing.

The median banner said 52% off; the median verified drop was 8.3% ($3.87). I separated seller list-price claims from my recorded price history and checked banner width against verified drops. The full method, tables and disclaimer are here: https://dealproven.com/articles/aliexpress-discounts-vs-verified-drops/

If useful for a piece on fake-looking discounts or marketplace pricing, I can provide the summary CSV and a chart-ready SVG, or a short quote. The citation-ready page is https://dealproven.com/data/ and the summary CSV is at https://dealproven.com/data/aliexpress-discount-study-2026-12-17.csv.

[Your name]
DealProven Editorial Team
hello@dealproven.com

## Social / community posts

- Show the chart or two numbers, not the affiliate link: "We tracked the price of 4,112 AliExpress listings for 13 days. 97.8% advertised a discount; 13.9% were actually below the price we recorded earlier. Breakdown of how banners compare with tracked drops: [study link]."
- Share the methodology post when a community asks "how do I tell if an AliExpress discount is real?" Use the data-study answer, not a deal link.
- Reddit / forums: read each community's self-promotion rule first. Many allow data posts with disclosure and prohibit affiliate links; comply strictly. Use a neutral account with a clear affiliation disclosure.
- Product Hunt / Indie Hackers / founder communities: angle is the tracking build and data, not the affiliate storefront.

## Tracking

- Use `npm run clicks:report` for on-site accepted clicks; compare with GSC clicks after 7 and 14 days.
- Keep referral links from outreach as normal URL citations; if UTM parameters are added later, document them rather than altering the canonical study URL.
- No paid link schemes, PBNs, comment spam or AI comment campaigns. Earn links with the data.

## Manual/time-gated checklist

- GSC Performance + Page indexing re-export at day 7 and day 14 (see `docs/measurement.md`); compare against the 24 December baseline.
- Bing Webmaster Tools: verified and accessible (site `dealproven.com`). Sitemaps were resubmitted on 25 Dec and re-read; URL Submission batches run on 28–29 Dec to cover all live product URLs. Recheck Site Explorer, URL Inspection and `site:dealproven.com` in 3–7 days. IndexNow submits the current sitemap on deploy.
- Add a second named reviewer only if a real person takes that responsibility.
- Optional: R2 mirror for product images (requires enabling R2 bucket/public delivery); Clerk accounts (requires Clerk keys and allowed-origin setup).
