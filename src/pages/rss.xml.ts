import { priceDrops, site, formatMoney } from "../data/site";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET = () => {
  const siteUrl = "https://gadgetstealdeal.com";
  const items = priceDrops.slice(0, 50).map((product) => {
    const url = `${siteUrl}/products/${product.slug}/`;
    const title = `${product.shortTitle} — ${formatMoney(product.price ?? 0)} (−${(product.lastDropPct ?? 0).toFixed(0)}%)`;
    const description = [
      product.previousPrice != null ? `Was ${formatMoney(product.previousPrice)}` : null,
      product.price != null ? `now ${formatMoney(product.price)}` : null,
      product.droppedLabel ? `Dropped ${product.droppedLabel}` : null,
      `Positive product rating ${product.rating.toFixed(1)} / 5.`,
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

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escape(site.name)} — Verified Price Drops</title>
    <link>${siteUrl}/price-drops/</link>
    <description>${escape(site.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(site.lastCheckedAt).toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
