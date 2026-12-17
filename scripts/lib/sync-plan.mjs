export const shouldFullSync = (lastFullSync, now) => {
  if (!lastFullSync) return true;
  return String(lastFullSync).slice(0, 10) < String(now).slice(0, 10);
};

export const selectProductsToWrite = (catalog, previousPrices, full, discoveredIds = null) => {
  const wasDiscovered = (item) => !discoveredIds || discoveredIds.has(String(item.id));
  if (full && !discoveredIds) return catalog;
  return catalog.filter((item) => {
    if (!wasDiscovered(item)) return false;
    if (full) return true;
    const previous = previousPrices.get(item.id);
    return (
      !previous ||
      previous.price == null ||
      item.price == null ||
      Number(previous.price) !== Number(item.price)
    );
  });
};

// Products returned by the API but removed by caps/validation must not remain
// active with frozen prices. Products absent from discovery are handled by the
// separate age-based retirement rule.
export const selectDiscoveredButExcludedIds = (previousProducts, discoveredIds, publishedIds) =>
  [...previousProducts.keys()].filter(
    (id) => discoveredIds.has(String(id)) && !publishedIds.has(String(id)),
  );

export const isSyncDue = (lastChecked, now, intervalHours = 6) => {
  if (!lastChecked) return true;
  const previousTime = Date.parse(String(lastChecked));
  const currentTime = Date.parse(String(now));
  if (!Number.isFinite(previousTime) || !Number.isFinite(currentTime)) return true;
  return currentTime - previousTime >= intervalHours * 3_600_000;
};

export const selectStaleProductIds = (previousProducts, seenIds, now, staleAfterDays = 7) => {
  const currentTime = Date.parse(String(now));
  if (!Number.isFinite(currentTime)) return [];
  const cutoff = currentTime - staleAfterDays * 86_400_000;
  return [...previousProducts.entries()]
    .filter(([id, row]) => {
      if (seenIds.has(id)) return false;
      const lastChecked = Date.parse(String(row.last_checked_at || row.synced_at || ""));
      // Missing or invalid dates are kept deliberately: retirement must be
      // conservative and based on positive evidence of staleness.
      return Number.isFinite(lastChecked) && lastChecked <= cutoff;
    })
    .map(([id]) => id);
};
