import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  // Set SITE_URL at build time to get canonical, hreflang and Open Graph links for the final domain.
  site: process.env.SITE_URL || undefined,
  // Subfolder the site is served from, such as /bolsadevalores on GitHub Pages.
  base: process.env.BASE_PATH || '/',
  integrations: [react()],
  devToolbar: { enabled: false },
  i18n: { locales: ['es', 'en'], defaultLocale: 'es' },
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
