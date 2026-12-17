import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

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
        const lowValuePaths = ["/newsletter", "/site-map"];
        const hiddenCategories = [
          "air-fryers",
          "home-office",
          "baby-kids",
          "cleaning-organization",
          "smart-home",
          "personal-care",
          "phone-accessories",
          "kitchen-gadgets",
        ];
        if (
          privatePaths.some(
            (prefix) => path === prefix || path.startsWith(`${prefix}/`),
          )
        ) {
          return false;
        }
        if (lowValuePaths.includes(path) || path.split("/").includes("page")) return false;
        if (hiddenCategories.some((slug) => path === `/categories/${slug}`)) return false;
        return !path.endsWith("/404");
      },
      serialize: (item) => ({
        ...item,
        url:
          item.url.endsWith("/") || /\.[a-z0-9]+$/i.test(item.url)
            ? item.url
            : `${item.url}/`,
      }),
    }),
  ],
  build: {
    inlineStylesheets: 'auto',
  },
  devToolbar: {
    enabled: false,
  },
});
