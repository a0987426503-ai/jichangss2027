import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jichangss2027.top',
  trailingSlash: 'always',
  output: 'static',
  build: {
    format: 'directory',
    assets: '_ss_assets'
  },
  compressHTML: true,
  security: {
    checkOrigin: true
  },
  vite: {
    build: {
      sourcemap: false
    }
  }
});
