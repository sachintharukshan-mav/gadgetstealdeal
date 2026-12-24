import { readFile, rename, writeFile } from "node:fs/promises";
import { shortDate } from "./lib/price-metrics.mjs";
import { catalogSafetyError } from "./lib/catalog-guard.mjs";
import { applyCuration, curatedIdSet, loadCuratedProducts } from "./lib/curation.mjs";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // .env is optional in CI.
  }
}

const CF_ACCOUNT = process.env.CF_ACCOUNT_ID || "";
const CF_D1 = process.env.CF_D1_DATABASE_ID || "";
const CF_TOKEN = process.env.CF_API_TOKEN || "";

if (!CF_ACCOUNT || !CF_D1 || !CF_TOKEN) {
  console.error("Missing CF_ACCOUNT_ID / CF_D1_DATABASE_ID / CF_API_TOKEN.");
  process.exit(1);
}

const d1Rows = async (sql) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/d1/database/${CF_D1}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CF_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql }),
    },
  );
  const json = await response.json();
  if (!json.success) throw new Error(`D1 error: ${JSON.stringify(json.errors || json)}`);
  return json.result?.[0]?.results ?? [];
};

const [categories, rows, firstSeenRows, historyRows] = await Promise.all([
  d1Rows("SELECT slug, name FROM categories"),
  d1Rows("SELECT * FROM products WHERE status = 'active' ORDER BY recent_orders DESC"),
  d1Rows("SELECT product_id, MIN(recorded_at) AS first_seen_at FROM price_history GROUP BY product_id"),
  d1Rows(`
    SELECT ph.product_id AS product_id, ph.price AS price, MIN(ph.recorded_at) AS recorded_at
    FROM price_history ph
    JOIN products p ON p.id = ph.product_id
    WHERE p.status = 'active' AND ph.price IS NOT NULL AND ph.price > 0
    GROUP BY ph.product_id, ph.recorded_at
    ORDER BY ph.product_id, MIN(ph.recorded_at)
  `),
]);
const categoryNames = new Map(categories.map((row) => [String(row.slug), String(row.name)]));
const firstSeenById = new Map(
  firstSeenRows.map((row) => [String(row.product_id), row.first_seen_at ? String(row.first_seen_at) : null]),
);
const historyById = new Map();
for (const row of historyRows) {
  const id = String(row.product_id);
  const price = Number(row.price);
  const at = String(row.recorded_at || "");
  if (!Number.isFinite(price) || price <= 0 || !at) continue;
  let points = historyById.get(id);
  if (!points) {
    points = [];
    historyById.set(id, points);
  }
  points.push([at, price]);
}

const parseImages = (value) => {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const curatedIds = curatedIdSet(await loadCuratedProducts());
const catalog = applyCuration(
  rows.map((row) => {
    const images = parseImages(row.images_json);
    const checkedAt = row.last_checked_at || row.synced_at;
    return {
      id: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      shortTitle: String(row.short_title || row.title),
      summary: String(row.summary || ""),
      category: categoryNames.get(String(row.category_slug)) || String(row.category_slug || "Home Gadgets"),
      categorySlug: String(row.category_slug || ""),
      image: String(row.main_image_url || images[0] || ""),
      images,
      price: row.price == null ? null : Number(row.price),
      listPrice: row.original_price == null ? null : Number(row.original_price),
      discount: Number(row.discount || 0),
      rating: Number(row.rating || 0),
      reviewCount: Number(row.recent_orders || row.rating_count || 0),
      recentOrders: Number(row.recent_orders || 0),
      sellerRating: row.seller_rating == null ? null : Number(row.seller_rating),
      affiliateUrl: String(row.affiliate_url || ""),
      aliExpressUrl: String(row.ali_express_url || ""),
      checkedLabel: shortDate(checkedAt),
      checkedAt,
      firstSeenAt: firstSeenById.get(String(row.id)) || checkedAt,
      badge: row.badge || null,
      droppedLabel: row.dropped_label || null,
      lowestPrice: row.lowest_price == null ? null : Number(row.lowest_price),
      lowestPrice30: row.lowest_price_30 == null ? null : Number(row.lowest_price_30),
      averagePrice30: row.average_price_30 == null ? null : Number(row.average_price_30),
      historyPoints: Number(row.history_points || 0),
      historyDays: Number(row.history_days || 0),
      lastDropAt: row.last_drop_at || null,
      lastDropPct: row.last_drop_pct == null ? null : Number(row.last_drop_pct),
      previousPrice: row.last_drop_from_price == null ? null : Number(row.last_drop_from_price),
      lastPriceChangeAt: row.last_price_change_at || null,
      history: historyById.get(String(row.id)) ?? [],
    };
  }),
  curatedIds,
);

let previousCount = 0;
try {
  const previous = JSON.parse(await readFile("src/data/catalog.json", "utf8"));
  if (Array.isArray(previous)) previousCount = previous.length;
} catch {
  // The first export has no previous snapshot to compare against.
}

const safetyError = catalogSafetyError(catalog, previousCount);
if (safetyError) {
  console.error(safetyError);
  process.exit(1);
}

const output = "src/data/catalog.json";
const temporary = `${output}.tmp`;
await writeFile(temporary, JSON.stringify(catalog, null, 2), "utf8");
await rename(temporary, output);
console.log(`Exported ${catalog.length} active products to ${output} (${catalog.filter((item) => item.indexable).length} curated indexable) with ${historyRows.length} recorded price checks.`);
