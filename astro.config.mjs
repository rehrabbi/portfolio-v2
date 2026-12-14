// @ts-check
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://rabbyte-dev2.vercel.app',
  output: 'static',
  integrations: [sitemap()],
})
