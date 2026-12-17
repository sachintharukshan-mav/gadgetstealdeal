import assert from "node:assert/strict";
import test from "node:test";
import { isSyncDue, selectDiscoveredButExcludedIds, selectProductsToWrite, selectStaleProductIds, shouldFullSync } from "./sync-plan.mjs";

const catalog = [
  { id: "a", price: 10 },
  { id: "b", price: 20 },
  { id: "c", price: null },
  { id: "d", price: 40 },
];

const previous = new Map([
  ["a", { price: 10 }],
  ["b", { price: 25 }],
  ["c", { price: 30 }],
]);

test("runs a full sync when no previous full run is recorded", () => {
  assert.equal(shouldFullSync(null, "2026-12-06T00:05:00.000Z"), true);
});

test("runs a full sync when the last full run was on an earlier UTC day", () => {
  assert.equal(
    shouldFullSync("2026-12-05T20:00:00.000Z", "2026-12-06T00:05:00.000Z"),
    true,
  );
});

test("stays incremental on the same UTC day", () => {
  assert.equal(
    shouldFullSync("2026-12-06T00:05:00.000Z", "2026-12-06T06:05:00.000Z"),
    false,
  );
});

test("a full sync writes every product", () => {
  assert.equal(selectProductsToWrite(catalog, previous, true), catalog);
});

test("an incremental sync writes new products and price changes only", () => {
  const ids = selectProductsToWrite(catalog, previous, false).map((item) => item.id);
  assert.deepEqual(ids, ["b", "c", "d"]);
});

test("an incremental sync skips products whose price is unchanged", () => {
  const ids = selectProductsToWrite(catalog, previous, false).map((item) => item.id);
  assert.equal(ids.includes("a"), false);
});

test("an empty price on either side is treated as a change", () => {
  const ids = selectProductsToWrite(
    [
      { id: "x", price: null },
      { id: "y", price: 12 },
    ],
    new Map([
      ["x", { price: 12 }],
      ["y", { price: null }],
    ]),
    false,
  ).map((item) => item.id);
  assert.deepEqual(ids, ["x", "y"]);
});

test("sync is due without a previous check or after the interval", () => {
  assert.equal(isSyncDue(null, "2026-12-11T12:00:00.000Z"), true);
  assert.equal(isSyncDue("2026-12-11T05:59:59.000Z", "2026-12-11T12:00:00.000Z"), true);
});

test("sync is skipped inside the interval", () => {
  assert.equal(isSyncDue("2026-12-11T06:00:01.000Z", "2026-12-11T12:00:00.000Z"), false);
});

test("stale retirement ignores products seen in the current discovery run", () => {
  const rows = new Map([["seen", { last_checked_at: "2026-12-01T00:00:00.000Z" }]]);
  assert.deepEqual(selectStaleProductIds(rows, new Set(["seen"]), "2026-12-11T00:00:00.000Z"), []);
});

test("stale retirement selects only old products missing from discovery", () => {
  const rows = new Map([
    ["old", { last_checked_at: "2026-12-01T00:00:00.000Z" }],
    ["recent", { last_checked_at: "2026-12-10T00:00:00.000Z" }],
    ["unknown", { last_checked_at: null }],
  ]);
  assert.deepEqual(selectStaleProductIds(rows, new Set(), "2026-12-11T00:00:00.000Z"), ["old"]);
});

test("merge-retained products are not rewritten as freshly discovered", () => {
  const discovered = new Set(["a"]);
  const ids = selectProductsToWrite(catalog, previous, true, discovered).map((item) => item.id);
  assert.deepEqual(ids, ["a"]);
});

test("incremental writes require both discovery and a price change", () => {
  const discovered = new Set(["a", "b"]);
  const ids = selectProductsToWrite(catalog, previous, false, discovered).map((item) => item.id);
  assert.deepEqual(ids, ["b"]);
});

test("products discovered but excluded by caps are deactivated", () => {
  const previousProducts = new Map([["a", {}], ["b", {}], ["c", {}]]);
  const discovered = new Set(["a", "b"]);
  const published = new Set(["a"]);
  assert.deepEqual(selectDiscoveredButExcludedIds(previousProducts, discovered, published), ["b"]);
});
