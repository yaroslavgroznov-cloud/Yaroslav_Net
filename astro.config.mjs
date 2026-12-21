import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://groznov.net',
  trailingSlash: 'never',
  // 21.12.2026: страницы — файлами (about.html), а не каталогами (about/index.html).
  // Каталог Cloudflare Pages отдавал 308 /about -> /about/, тогда как canonical,
  // hreflang и sitemap называют /about: Google видел цепочку и не индексировал.
  build: { format: 'file' },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ru', 'uk'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !/^\/en\/?$/.test(new URL(page).pathname),
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en-US', ru: 'ru-RU', uk: 'uk-UA' },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
