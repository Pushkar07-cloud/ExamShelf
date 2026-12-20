import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'rb-assets',
    emptyOutDir: true
  },
  server: {
    proxy: {
      '/data': 'http://127.0.0.1:8787',
      '/papers': 'http://127.0.0.1:8787',
      '/assets': 'http://127.0.0.1:8787',
      '/api': 'http://127.0.0.1:8787'
    }
  }
});
