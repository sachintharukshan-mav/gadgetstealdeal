export const shouldFullSync = (lastFullSync, now) => {
  if (!lastFullSync) return true;
  return String(lastFullSync).slice(0, 10) < String(now).slice(0, 10);
};

export const selectProductsToWrite = (catalog, previousPrices, full) => {
  if (full) return catalog;
  return catalog.filter((item) => {
    const previous = previousPrices.get(item.id);
    return (
      !previous ||
      previous.price == null ||
      item.price == null ||
      Number(previous.price) !== Number(item.price)
    );
  });
};
