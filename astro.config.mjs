import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { LOCALES, MIR } from './src/i18n/locales.ts';

// Только публичный HTTPS-origin. Путь, параметры и данные входа в сборку не попадают.
const svyaz = process.env.SVYAZ_ORIGIN ?? ''
if (svyaz && (!URL.canParse(svyaz) || !svyaz.startsWith('https://') ||
  ![new URL(svyaz).origin, new URL(svyaz).origin + '/'].includes(svyaz))) {
  throw new Error('SVYAZ_ORIGIN: нужен HTTPS-адрес без пути, параметров и данных входа')
}

export default defineConfig({
  site: 'https://groznov.net',
  trailingSlash: 'never',
  // 21.12.2026: страницы — файлами (about.html), а не каталогами (about/index.html).
  // Каталог Cloudflare Pages отдавал 308 /about -> /about/, тогда как canonical,
  // hreflang и sitemap называют /about: Google видел цепочку и не индексировал.
  build: { format: 'file' },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ru', 'uk', ...MIR],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !/^\/en\/?$/.test(new URL(page).pathname),
      i18n: {
        defaultLocale: 'en',
        // Теги те же, что в hreflang страниц: расхождение поисковик читает как ошибку
        locales: Object.fromEntries(LOCALES.map((l) => [l.code, l.tag])),
      },
    }),
  ],
  vite: {
    define: { 'import.meta.env.SVYAZ_ORIGIN': JSON.stringify(svyaz) },
    plugins: [tailwindcss()],
  },
});
