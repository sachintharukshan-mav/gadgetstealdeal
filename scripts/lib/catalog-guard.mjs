export const catalogSafetyError = (rows, previousCount = 0, options = {}) => {
  const minimumProducts = options.minimumProducts ?? 50;
  const minimumRatio = options.minimumRatio ?? 0.5;

  if (!Array.isArray(rows) || rows.length === 0) {
    return "Catalog is empty; refusing to build or deploy it.";
  }
  if (rows.length < minimumProducts) {
    return `Catalog has only ${rows.length} products; the safety minimum is ${minimumProducts}.`;
  }

  const ids = new Set();
  const slugs = new Set();
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row || !row.id || !row.slug || !row.title) {
      return `Catalog row ${index} is missing an id, slug or title.`;
    }
    const id = String(row.id);
    const slug = String(row.slug);
    if (ids.has(id)) return `Catalog contains duplicate product id ${id}.`;
    if (slugs.has(slug)) return `Catalog contains duplicate product slug ${slug}.`;
    ids.add(id);
    slugs.add(slug);
  }

  if (previousCount >= minimumProducts && rows.length < Math.floor(previousCount * minimumRatio)) {
    return `Catalog dropped from ${previousCount} to ${rows.length} products; refusing a partial export.`;
  }
  return null;
};
