import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.PORTFOLIO_SITE || undefined,
  base: process.env.PORTFOLIO_BASE || '/',
  output: 'static',
  trailingSlash: 'ignore',
  vite: { plugins: [tailwind()] },
});
