import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeHtmlInternalLinks } from "./lib/internal-links.mjs";

const htmlFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(path)));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
};

const files = await htmlFiles("dist");
let changedFiles = 0;
for (const file of files) {
  const source = await readFile(file, "utf8");
  const normalized = normalizeHtmlInternalLinks(source);
  if (normalized !== source) {
    await writeFile(file, normalized, "utf8");
    changedFiles += 1;
  }
}
console.log(`Normalized internal links in ${changedFiles} of ${files.length} HTML files.`);
