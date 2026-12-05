import assert from "node:assert/strict";
import test from "node:test";
import { computePriceSignals, relativeDays, shortDate } from "./price-metrics.mjs";

const NOW = "2026-12-05T12:00:00.000Z";
const daysAgo = (days) => new Date(new Date(NOW).getTime() - days * 86_400_000).toISOString();

test("no history: no badge, no fake lowest", () => {
  const result = computePriceSignals({
    price: 50,
    previous: { price: 60 },
    now: NOW,
  });
  assert.equal(result.badge, null);
  assert.equal(result.droppedLabel, shortDate(NOW));
  assert.equal(result.lastDropPct, 16.67);
  assert.equal(result.previousPrice, 60);
  assert.equal(result.historyDays, 0);
});

test("seven days and four checks: current price is the lowest", () => {
  const result = computePriceSignals({
    price: 50,
    previous: { price: 50 },
    aggregate: {
      lowest_price: 55,
      lowest_price_30: 55,
      average_price_30: 60,
      average_price: 60,
      history_points: 5,
      first_seen: daysAgo(8),
    },
    now: NOW,
  });
  assert.equal(result.badge, "lowest");
  assert.equal(result.droppedLabel, null);
  assert.equal(result.historyDays, 8);
  assert.equal(result.lowestPrice, 50);
});

test("seven days of history: below the tracked average is a good price", () => {
  const result = computePriceSignals({
    price: 52,
    previous: { price: 52 },
    aggregate: {
      lowest_price: 45,
      lowest_price_30: 45,
      average_price_30: 60,
      average_price: 60,
      history_points: 6,
      first_seen: daysAgo(10),
    },
    now: NOW,
  });
  assert.equal(result.badge, "good");
  assert.equal(result.lowestPrice, 45);
});

test("thin history does not earn a badge", () => {
  const result = computePriceSignals({
    price: 50,
    previous: { price: 50 },
    aggregate: {
      lowest_price: 50,
      lowest_price_30: 50,
      average_price_30: 60,
      average_price: 60,
      history_points: 2,
      first_seen: daysAgo(2),
    },
    now: NOW,
  });
  assert.equal(result.badge, null);
  assert.equal(result.historyDays, 2);
});

test("a price increase clears an old drop", () => {
  const result = computePriceSignals({
    price: 65,
    previous: {
      price: 60,
      last_drop_at: daysAgo(3),
      last_drop_pct: 10,
      last_drop_from_price: 66,
    },
    now: NOW,
  });
  assert.equal(result.droppedLabel, null);
  assert.equal(result.lastDropAt, null);
  assert.equal(result.previousPrice, null);
});

test("an old drop is kept as history but not shown as recent", () => {
  const result = computePriceSignals({
    price: 50,
    previous: {
      price: 50,
      last_drop_at: daysAgo(20),
      last_drop_pct: 16.67,
      last_drop_from_price: 60,
    },
    now: NOW,
  });
  assert.equal(result.droppedLabel, null);
  assert.equal(result.lastDropAt, daysAgo(20));
  assert.equal(result.lastDropPct, 16.67);
  assert.equal(result.previousPrice, 60);
});

test("relative date labels", () => {
  assert.equal(relativeDays(daysAgo(0), NOW), "today");
  assert.equal(relativeDays(daysAgo(1), NOW), "1 day ago");
  assert.equal(relativeDays(daysAgo(6), NOW), "6 days ago");
});
