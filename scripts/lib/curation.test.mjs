import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  applyCuration,
  curatedIdSet,
  loadCuratedProducts,
  parseCuratedProducts,
} from "./curation.mjs";

test("parseCuratedProducts rejects empty or malformed allowlists", () => {
  assert.throws(() => parseCuratedProducts({ products: [] }), /non-empty/);
  assert.throws(() => parseCuratedProducts({ products: [{ slug: "no-id" }] }), /without an id/);
  assert.throws(() => parseCuratedProducts(null), /non-empty/);
});

test("parseCuratedProducts dedupes ids and keeps evidence fields", () => {
  const list = parseCuratedProducts({
    products: [
      { id: 123, slug: "a", reasons: ["gsc"] },
      { id: "123", slug: "a", reasons: ["category-leader"] },
      { id: "456", slug: "b" },
    ],
  });
  assert.equal(list.length, 2);
  assert.equal(list[0].id, "123");
  assert.deepEqual(list[0].reasons, ["gsc"]);
});

test("applyCuration marks curated rows true and all others false", () => {
  const catalog = [{ id: "1", slug: "a" }, { id: "2", slug: "b" }, { id: 3, slug: "c" }];
  const marked = applyCuration(catalog, curatedIdSet([{ id: "1" }, { id: 3 }]));
  assert.deepEqual(marked.map((row) => [row.id, row.indexable]), [["1", true], ["2", false], [3, true]]);
  assert.throws(() => applyCuration(catalog, new Set()), /empty/);
});

test("repository curated allowlist is valid and stays within the intended range", async () => {
  const curated = await loadCuratedProducts();
  assert.ok(curated.length >= 150 && curated.length <= 300, `unexpected curated count ${curated.length}`);
  const raw = JSON.parse(await readFile("src/data/curated-products.json", "utf8"));
  assert.ok(raw.generatedAt);
  assert.equal(new Set(curated.map((entry) => entry.id)).size, curated.length);
});
