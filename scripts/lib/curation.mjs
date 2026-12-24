import { readFile } from "node:fs/promises";

export const CURATED_PATH = "src/data/curated-products.json";

export const parseCuratedProducts = (value) => {
  const list = Array.isArray(value) ? value : value?.products;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("curated-products.json must contain a non-empty products array.");
  }
  const byId = new Map();
  for (const entry of list) {
    if (!entry || entry.id === undefined || entry.id === null || entry.id === "") {
      throw new Error("curated-products.json contains an entry without an id.");
    }
    const id = String(entry.id);
    if (!byId.has(id)) byId.set(id, { ...entry, id });
  }
  if (byId.size === 0) {
    throw new Error("curated-products.json has no unique product ids.");
  }
  return [...byId.values()];
};

export const loadCuratedProducts = async (file = CURATED_PATH) =>
  parseCuratedProducts(JSON.parse(await readFile(file, "utf8")));

export const curatedIdSet = (products) => new Set(products.map((product) => String(product.id)));

/**
 * Mark every catalogue row with the indexable flag derived from the curated
 * allowlist. The flag is the single source of truth for sitemap, robots noindex
 * and public listing surfaces.
 */
export const applyCuration = (catalog, curatedIds) => {
  if (!Array.isArray(catalog)) throw new Error("Catalog data must be an array.");
  if (!curatedIds || curatedIds.size === 0) {
    throw new Error("Curated allowlist is empty; refusing to mark the whole catalogue noindex.");
  }
  return catalog.map((row) => ({
    ...row,
    indexable: curatedIds.has(String(row.id)),
  }));
};
