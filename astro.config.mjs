import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const root = dirname(fileURLToPath(import.meta.url));

// Guide updated dates (src/data/site.ts): slug followed by date.
const siteSource = readFileSync(resolve(root, 'src/data/site.ts'), 'utf8');
const guideLastmod = new Map();
for (const match of siteSource.matchAll(
  /slug:\s*"([^"]+)",\s*date:\s*"(\d{4}-\d{2}-\d{2})"/g,
)) {
  guideLastmod.set(match[1], match[2]);
}

// Product and category last check dates (src/data/catalog.json).
const catalog = JSON.parse(readFileSync(resolve(root, 'src/data/catalog.json'), 'utf8'));
const productLastmod = new Map();
const categoryLastmod = new Map();
let latestCatalogDate = '';
for (const product of catalog) {
  const date = typeof product.checkedAt === 'string' ? product.checkedAt.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
  if (product.slug) productLastmod.set(product.slug, date);
  if (product.categorySlug) {
    const previous = categoryLastmod.get(product.categorySlug);
    if (!previous || date > previous) categoryLastmod.set(product.categorySlug, date);
  }
  if (date > latestCatalogDate) latestCatalogDate = date;
}
const latestGuideDate = [...guideLastmod.values()].sort().at(-1) ?? '';
const latestSiteDate =
  latestCatalogDate > latestGuideDate ? latestCatalogDate : latestGuideDate;

const lastmodForPath = (path) => {
  const article = path.match(/^\/articles\/([^/]+)\/$/);
  if (article) return guideLastmod.get(article[1]);
  const product = path.match(/^\/products\/([^/]+)\/$/);
  if (product) return productLastmod.get(product[1]);
  const category = path.match(/^\/categories\/([^/]+)\/$/);
  if (category) return categoryLastmod.get(category[1]);
  if (
    ['/', '/articles/', '/categories/', '/price-drops/', '/special-offers/'].includes(path)
  ) {
    return latestSiteDate || undefined;
  }
  return undefined;
};

export default defineConfig({
  site: 'https://dealproven.com',
  output: 'static',
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/+$/, "") || "/";
        const privatePaths = ["/account", "/cart", "/search"];
        if (
          privatePaths.some(
            (prefix) => path === prefix || path.startsWith(`${prefix}/`),
          )
        ) {
          return false;
        }
        if (path.split("/").includes("page")) return false;
        return !path.endsWith("/404");
      },
      serialize: (item) => {
        const url =
          item.url.endsWith("/") || /\.[a-z0-9]+$/i.test(item.url)
            ? item.url
            : `${item.url}/`;
        const path = new URL(url).pathname;
        const lastmod = lastmodForPath(path);
        return {
          ...item,
          url,
          ...(lastmod ? { lastmod } : {}),
        };
      },
    }),
  ],
  build: {
    inlineStylesheets: 'auto',
  },
  devToolbar: {
    enabled: false,
  },
});
