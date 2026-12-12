import { isVerifiedDrop } from "./deal-rules.ts";
import type { Product } from "../data/site";

export type GiftSelectionOptions = {
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  categories?: string[];
  excludeIds?: Set<string>;
  maxPerCategory?: number;
  minOrders?: number;
  minRating?: number;
};

// Seasonal merchandising is deliberately narrower than the full catalogue.
// Unlisted/noise categories never enter a gift guide merely to fill a grid.
const GIFT_CATEGORY_WEIGHT: Record<string, number> = {
  projectors: 1.35,
  "outdoor-patio": 1.3,
  "tv-audio": 1.25,
  "coffee-makers": 1.2,
  "vacuums-floor-care": 1.15,
  "smart-speakers": 1.15,
  "streaming-devices": 1.1,
  gaming: 1.05,
  "car-tech": 1,
  "security-cameras": 0.95,
  "e-readers": 0.95,
  "fitness-wellness": 0.9,
  "pet-tech": 0.9,
  "air-climate": 0.9,
  "kitchen-appliances": 0.9,
  "toys-hobby": 0.8,
};

const titleKey = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 56);

export const giftScore = (product: Product): number => {
  const price = Number(product.price ?? 0);
  const orders = Number(product.recentOrders ?? product.reviewCount ?? 0);
  const dropPct = isVerifiedDrop(product) ? Number(product.lastDropPct ?? 0) : 0;
  const saving = isVerifiedDrop(product) && product.previousPrice != null
    ? Math.max(0, product.previousPrice - price)
    : 0;
  const badgeScore = product.badge === "lowest" ? 7 : product.badge === "good" ? 4 : 0;
  const categoryWeight = GIFT_CATEGORY_WEIGHT[product.categorySlug] ?? 0;
  return (
    (badgeScore + dropPct * 0.35 + Math.min(saving, 150) / 15) *
    Math.log10(orders + 10) *
    (product.rating / 5) *
    categoryWeight *
    (1 + Math.log10(price + 10) * 0.25)
  );
};

export const isGiftEligible = (product: Product, options: GiftSelectionOptions = {}): boolean => {
  const price = Number(product.price ?? 0);
  const orders = Number(product.recentOrders ?? product.reviewCount ?? 0);
  const hasDealSignal = product.badge === "lowest" || product.badge === "good" || isVerifiedDrop(product);
  return (
    price >= (options.minPrice ?? 20) &&
    price <= (options.maxPrice ?? Number.POSITIVE_INFINITY) &&
    orders >= (options.minOrders ?? 20) &&
    product.rating >= (options.minRating ?? 4.6) &&
    (GIFT_CATEGORY_WEIGHT[product.categorySlug] ?? 0) > 0 &&
    hasDealSignal &&
    (!options.categories || options.categories.includes(product.categorySlug))
  );
};

export const selectGiftProducts = (
  products: Product[],
  options: GiftSelectionOptions = {},
): Product[] => {
  const limit = options.limit ?? 12;
  const maxPerCategory = options.maxPerCategory ?? 3;
  const usedIds = new Set(options.excludeIds ?? []);
  const usedTitles = new Set<string>();
  const categoryCounts = new Map<string, number>();
  const picked: Product[] = [];

  const candidates = products
    .filter((product) => isGiftEligible(product, options) && !usedIds.has(product.id))
    .sort((a, b) => giftScore(b) - giftScore(a) || (b.recentOrders ?? 0) - (a.recentOrders ?? 0));

  for (const product of candidates) {
    const title = titleKey(product.title);
    const categoryCount = categoryCounts.get(product.categorySlug) ?? 0;
    if (usedTitles.has(title) || categoryCount >= maxPerCategory) continue;
    usedIds.add(product.id);
    usedTitles.add(title);
    categoryCounts.set(product.categorySlug, categoryCount + 1);
    picked.push(product);
    if (picked.length >= limit) break;
  }
  return picked;
};
