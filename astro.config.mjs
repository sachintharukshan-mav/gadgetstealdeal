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
