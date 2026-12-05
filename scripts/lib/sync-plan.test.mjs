import assert from "node:assert/strict";
import test from "node:test";
import { selectProductsToWrite, shouldFullSync } from "./sync-plan.mjs";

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
