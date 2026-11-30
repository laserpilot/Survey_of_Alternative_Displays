import { defineConfig } from 'astro/config';

// Same stack and conventions as blairneal.com (Astro 5, content collections, trailing slashes),
// deployed separately as its own destination.
export default defineConfig({
  site: 'https://displayatlas.example', // placeholder until a domain is picked
  trailingSlash: 'always',
  server: { host: '127.0.0.1', port: 4322 },
  devToolbar: { enabled: false },
  vite: { server: { fs: { allow: ['..'] } } },
});
