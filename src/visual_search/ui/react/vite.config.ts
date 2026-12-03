import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const base = process.env.UI_BASE_PATH || '/dataset-search/';

// Dev-only proxy. The browser calls same-origin `/api/...`; Vite forwards to
// the backend server-side, so CORS never applies. Point at any backend with:
//   VITE_API_TARGET=http://localhost:8888 npm run dev
// The `/api` prefix is stripped so `/api/pipelines` -> `<target>/v1/pipelines`.
const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:8888';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/v1'),
      },
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});
