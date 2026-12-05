import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://gadgetstealdeal.com',
  output: 'static',
  trailingSlash: 'never',
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes("/account") &&
        !page.includes("/cart") &&
        !page.includes("/search") &&
        !page.endsWith("/404"),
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
