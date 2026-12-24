import { readFile, rename, writeFile } from "node:fs/promises";
import { catalogSafetyError } from "./lib/catalog-guard.mjs";
import { applyCuration, curatedIdSet, loadCuratedProducts } from "./lib/curation.mjs";

const output = "src/data/catalog.json";
const readExisting = async () => {
  try {
    const data = JSON.parse(await readFile(output, "utf8"));
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
};
const writeAtomically = async (data) => {
  const temporary = `${output}.tmp`;
  await writeFile(temporary, JSON.stringify(data, null, 2), "utf8");
  await rename(temporary, output);
};

const existing = await readExisting();
const url = process.env.CATALOG_SNAPSHOT_URL;
if (!url) {
  const error = catalogSafetyError(existing, existing?.length ?? 0);
  if (!error) {
    console.log(`CATALOG_SNAPSHOT_URL not set; keeping the existing ${existing.length}-product catalog.`);
    process.exit(0);
  }
  if (process.env.PUBLIC_ALLOW_FIXTURE_CATALOG === "1") {
    console.warn("Using the fixture catalog because PUBLIC_ALLOW_FIXTURE_CATALOG=1 was set explicitly.");
    await writeAtomically([]);
    process.exit(0);
  }
  console.error(`${error} Run scripts/export-catalog.mjs first or set CATALOG_SNAPSHOT_URL.`);
  process.exit(1);
}

const response = await fetch(url, { headers: { "Cache-Control": "no-cache" } });
if (!response.ok) {
  console.error(`Could not fetch catalog snapshot: HTTP ${response.status}`);
  process.exit(1);
}
const curatedIds = curatedIdSet(await loadCuratedProducts());
const data = applyCuration(await response.json(), curatedIds);
const error = catalogSafetyError(data, existing?.length ?? 0);
if (error) {
  console.error(error);
  process.exit(1);
}
await writeAtomically(data);
console.log(`Wrote ${data.length} products to ${output} (${data.filter((item) => item.indexable).length} curated indexable)`);
