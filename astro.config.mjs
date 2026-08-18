// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const SITE = process.env.PUBLIC_SITE_URL || 'https://diypoolsandspas.com';

export default defineConfig({
  site: SITE,

  // Fully static: the only form on the site posts straight from the browser to the
  // Growthmap endpoint, so nothing needs a server runtime (playbook §4b).
  output: 'static',

  trailingSlash: 'always',
  build: { format: 'directory' },

  integrations: [
    sitemap({
      // Day archives and the search shell are navigational leftovers, not content.
      filter: (page) => !/\/blog\/\d{4}\/|\/search\/|\/404/.test(page),
    }),
  ],

  vite: { plugins: [tailwindcss()] },
});
