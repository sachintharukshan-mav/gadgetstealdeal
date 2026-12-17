import assert from "node:assert/strict";
import test from "node:test";
import { catalogSafetyError } from "./catalog-guard.mjs";

const rows = (count) => Array.from({ length: count }, (_, index) => ({
  id: `id-${index}`,
  slug: `product-${index}`,
  title: `Product ${index}`,
}));

test("accepts a complete catalog", () => {
  assert.equal(catalogSafetyError(rows(100), 100), null);
});

test("rejects an empty catalog", () => {
  assert.match(catalogSafetyError([], 100), /empty/i);
});

test("rejects a suspiciously small export", () => {
  assert.match(catalogSafetyError(rows(20), 100), /safety minimum/i);
  assert.match(catalogSafetyError(rows(60), 200), /dropped from 200 to 60/i);
});

test("rejects malformed rows", () => {
  const catalog = rows(50);
  catalog[4].slug = "";
  assert.match(catalogSafetyError(catalog, 50), /missing an id, slug or title/i);
});

test("rejects duplicate ids and slugs", () => {
  const duplicateId = rows(50);
  duplicateId[4].id = duplicateId[0].id;
  assert.match(catalogSafetyError(duplicateId, 50), /duplicate product id/i);

  const duplicateSlug = rows(50);
  duplicateSlug[4].slug = duplicateSlug[0].slug;
  assert.match(catalogSafetyError(duplicateSlug, 50), /duplicate product slug/i);
});
