import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const host = "dealproven.com";
const publicDir = "public";
const keyFile = readdirSync(publicDir).find((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
if (!keyFile) {
  console.error("No IndexNow key file found in public/.");
  process.exit(1);
}
const key = keyFile.replace(/\.txt$/i, "");
const keyLocation = `https://${host}/${keyFile}`;

const args = process.argv.slice(2);
const submitAll = args.includes("--all");
const explicit = args.filter((arg) => !arg.startsWith("--"));

let urls = [];
if (submitAll) {
  const sitemapPath = join("dist", "sitemap-0.xml");
  if (!existsSync(sitemapPath)) {
    console.error("dist/sitemap-0.xml not found; run the build first.");
    process.exit(1);
  }
  const xml = readFileSync(sitemapPath, "utf8");
  urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
} else {
  urls = explicit.map((value) =>
    /^https?:\/\//i.test(value) ? value : `https://${host}${value.startsWith("/") ? value : `/${value}`}`,
  );
}

if (urls.length === 0) {
  console.error("No URLs to submit. Pass --all or one or more paths/URLs.");
  process.exit(1);
}

const batches = [];
for (let index = 0; index < urls.length; index += 10000) {
  batches.push(urls.slice(index, index + 10000));
}

for (const urlList of batches) {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
  });
  console.log(`IndexNow: submitted ${urlList.length} URLs -> HTTP ${response.status}`);
  if (!response.ok) {
    console.error(await response.text());
    process.exit(1);
  }
}
