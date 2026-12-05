import { writeFile } from "node:fs/promises";

const url = process.env.CATALOG_SNAPSHOT_URL;
if (!url) {
  console.log("CATALOG_SNAPSHOT_URL not set; keeping the local fixture catalog.");
  process.exit(0);
}

const response = await fetch(url, { headers: { "Cache-Control": "no-cache" } });
if (!response.ok) {
  console.error(`Could not fetch catalog snapshot: HTTP ${response.status}`);
  process.exit(1);
}
const data = await response.json();
if (!Array.isArray(data)) {
  console.error("Catalog snapshot is not an array.");
  process.exit(1);
}
if (data.length === 0) {
  console.error("Catalog snapshot is empty; refusing to build a fixture-only production site.");
  process.exit(1);
}
await writeFile("src/data/catalog.json", JSON.stringify(data, null, 2), "utf8");
console.log(`Wrote ${data.length} products to src/data/catalog.json`);
