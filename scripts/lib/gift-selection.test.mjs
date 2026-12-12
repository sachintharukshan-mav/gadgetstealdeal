import assert from "node:assert/strict";
import test from "node:test";
import { isGiftEligible, selectGiftProducts } from "../../src/lib/gift-selection.ts";

const product = (overrides = {}) => ({
  id: "p1",
  slug: "projector-one",
  title: "Portable Projector One",
  shortTitle: "Projector One",
  pitch: "A test product",
  image: "/test.jpg",
  alt: "Test product",
  price: 48,
  listPrice: 80,
  discount: 40,
  rating: 4.9,
  reviewCount: 120,
  recentOrders: 120,
  badge: null,
  checkedLabel: "today",
  droppedLabel: "today",
  lowestPrice: 48,
  lowestPrice30: 48,
  averagePrice30: 60,
  historyPoints: 8,
  historyDays: 10,
  lastDropAt: "2026-12-12T00:00:00.000Z",
  lastDropPct: 20,
  previousPrice: 60,
  category: "Projectors",
  categorySlug: "projectors",
  ...overrides,
});

test("a strong verified gift is eligible while seller-list-only hype is not", () => {
  assert.equal(isGiftEligible(product()), true);
  assert.equal(isGiftEligible(product({ lastDropPct: null, previousPrice: null, droppedLabel: undefined })), false);
});

test("gift eligibility enforces ratings, orders and curated categories", () => {
  assert.equal(isGiftEligible(product({ rating: 4.5 })), false);
  assert.equal(isGiftEligible(product({ recentOrders: 10, reviewCount: 10 })), false);
  assert.equal(isGiftEligible(product({ categorySlug: "phone-accessories" })), false);
});

test("price-band boundaries are inclusive and do not leak into other bands", () => {
  const items = [
    product({ id: "low", price: 50, previousPrice: 60 }),
    product({ id: "mid", slug: "coffee-one", title: "Coffee Maker One", categorySlug: "coffee-makers", price: 100, previousPrice: 120, badge: "good" }),
    product({ id: "high", slug: "audio-one", title: "Premium Audio One", categorySlug: "tv-audio", price: 250, previousPrice: 300, badge: "lowest" }),
  ];
  assert.deepEqual(selectGiftProducts(items, { maxPrice: 50 }).map((item) => item.id), ["low"]);
  assert.deepEqual(selectGiftProducts(items, { minPrice: 50.01, maxPrice: 100 }).map((item) => item.id), ["mid"]);
  assert.deepEqual(selectGiftProducts(items, { minPrice: 100.01, maxPrice: 250 }).map((item) => item.id), ["high"]);
});

test("selection removes near-duplicates and caps each category", () => {
  const items = [
    product(),
    product({ id: "p2", slug: "projector-variant", title: "Portable Projector One" }),
    product({ id: "p3", slug: "projector-two", title: "Portable Projector Two" }),
    product({ id: "p4", slug: "projector-three", title: "Portable Projector Three" }),
    product({ id: "p5", slug: "coffee-one", title: "Coffee Maker One", categorySlug: "coffee-makers", badge: "good" }),
  ];
  const selected = selectGiftProducts(items, { limit: 10, maxPerCategory: 2 });
  assert.equal(selected.filter((item) => item.categorySlug === "projectors").length, 2);
  assert.equal(new Set(selected.map((item) => item.id)).size, selected.length);
  assert.equal(selected.some((item) => item.categorySlug === "coffee-makers"), true);
});
