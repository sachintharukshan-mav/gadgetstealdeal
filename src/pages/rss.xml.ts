import { latestGuides, priceDrops, site, formatMoney } from "../data/site";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET = () => {
  const siteUrl = "https://dealproven.com";
  const articleItems = latestGuides.map((guide) => {
    const url = `${siteUrl}/articles/${guide.slug}/`;
    const published = new Date(`${guide.date}T12:00:00.000Z`);
    return `    <item>
      <title>${escape(guide.title)}</title>
      <link>${escape(url)}</link>
      <guid isPermaLink="true">${escape(url)}</guid>
      <pubDate>${published.toUTCString()}</pubDate>
      <category>${escape(guide.tag)}</category>
      <description>${escape(guide.excerpt)}</description>
    </item>`;
  });

  const items = priceDrops.slice(0, 50).map((product) => {
    const url = `${siteUrl}/products/${product.slug}/`;
    const title = `${product.shortTitle} — ${formatMoney(product.price ?? 0)} (−${(product.lastDropPct ?? 0).toFixed(0)}%)`;
    const description = [
      product.previousPrice != null ? `Was ${formatMoney(product.previousPrice)}` : null,
      product.price != null ? `now ${formatMoney(product.price)}` : null,
      product.droppedLabel ? `Dropped ${product.droppedLabel}` : null,
      product.sellerRating != null ? `${product.sellerRating}% positive AliExpress evaluation.` : null,
    ]
      .filter(Boolean)
      .join(". ");
    return `    <item>
      <title>${escape(title)}</title>
      <link>${escape(url)}</link>
      <guid isPermaLink="true">${escape(url)}</guid>
      <pubDate>${new Date(product.lastDropAt || product.checkedAt || site.lastCheckedAt).toUTCString()}</pubDate>
      <description>${escape(description)}</description>
    </item>`;
  });

  const giftUrl = `${siteUrl}/gifts/`;
  const giftItem = `    <item>
      <title>Holiday gift deals with verified savings</title>
      <link>${giftUrl}</link>
      <guid isPermaLink="true">${giftUrl}</guid>
      <pubDate>${new Date(site.lastCheckedAt).toUTCString()}</pubDate>
      <description>Curated gifts under $50, $100 and $250, selected for tracked savings, AliExpress evaluation and recent order history.</description>
    </item>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escape(site.name)} — Verified Price Drops</title>
    <link>${siteUrl}/price-drops/</link>
    <description>${escape(site.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(site.lastCheckedAt).toUTCString()}</lastBuildDate>
${giftItem}
${articleItems.join("\n")}
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
