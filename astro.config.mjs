import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import webmcp from './src/integrations/webmcp/index.mjs';
import cvPdfs from './src/integrations/cv-pdfs.mjs';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  build: { inlineStylesheets: 'always' },
  adapter: vercel({
    edgeMiddleware: true
  }),
  integrations: [tailwind(), sitemap(), mdx(), react(), webmcp(), cvPdfs()],
  markdown: {
    shikiConfig: {
      theme: 'material-theme-palenight',
      wrap: true
    }
  },
  site: 'https://petermekhaeil.com',
  output: 'server'
});
