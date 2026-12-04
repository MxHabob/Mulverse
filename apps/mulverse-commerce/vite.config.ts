import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      files: {
        assets: 'public',
      },
      adapter: adapter(),
    }),
  ],
  server: {
    host: '127.0.0.1',
    port: 3001,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  ssr: {
    noExternal: [
      '@mulverse/sdk',
      '@mulverse/auth',
      '@mulverse/catalog',
      '@mulverse/ui',
      '@mulverse/svelte-grid',
    ],
  },
});
