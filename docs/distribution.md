# Distribution and link-building kit

DealProven is a new domain (registered 17 December 2026). On-site fixes cannot replace earned links and distribution. Use the price-history studies as the story, not the affiliate pages.

## Assets

| Asset | URL | Best numbers |
|---|---|---|
| Data study | `/articles/aliexpress-discounts-vs-verified-drops/` | 4,112 active listings; 4,022 (97.8%) showed a discount; 571 (13.9%) had a verified drop vs our recorded price; median banner 52% vs median verified drop 8.3% ($3.87); first 13 days of tracking |
| Weekly verified drops | `/articles/verified-price-drops-17-december-2026/` | 11 verified drops; 70mai 4K dash cam at $54.99 (down 44.1%); OUKITEL P800 at $239.09; methodology and exclusions |
| Data & citation hub | `/data/` | Citable summary, methodology, press/editor contact, link to both studies |
| Live tracker | `/price-drops/` | 146 verified drops in last 30 days (24 Dec build), paginated; updates with sync |
| Founder/editor profile | `/authors/sachintha-rukshan/` | Sachintha Rukshan, founder & editor; what the site does and does not claim |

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

Subject: Data: 97.8% of AliExpress listings showed a discount, only 13.9% had a real drop

Hi [name],

I track prices on 4,112 AliExpress home-tech listings. In the first 13 days of tracking, 4,022 listings (97.8%) showed a list-price discount, but only 571 (13.9%) were below the previous price I had actually recorded for that listing.

The median banner said 52% off; the median verified drop was 8.3% ($3.87). I separated seller list-price claims from my recorded price history and checked banner width against verified drops. The full method, tables and disclaimer are here: https://dealproven.com/articles/aliexpress-discounts-vs-verified-drops/

If useful for a piece on fake-looking discounts or marketplace pricing, I can provide the dataset summary or a short quote. The citation-ready summary is at https://dealproven.com/data/.

[Your name]
Sachintha Rukshan
Founder & Editor, DealProven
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
- Bing Webmaster Tools: verify the site with the Microsoft account, import from GSC if available, submit `https://dealproven.com/sitemap-index.xml`, and confirm `site:dealproven.com` starts returning pages. IndexNow already submits the 361-URL sitemap on deploy.
- Add a second named reviewer only if a real person takes that responsibility.
- Optional: R2 mirror for product images (requires enabling R2 bucket/public delivery); Clerk accounts (requires Clerk keys and allowed-origin setup).
