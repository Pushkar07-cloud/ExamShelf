import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function preloadCriticalFonts() {
  return {
    name: 'preload-critical-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx?.bundle;
        if (!bundle) return html;
        const tags = [];
        for (const fileName of Object.keys(bundle)) {
          if (/^rb-assets\/nugget-almairatype-.*\.ttf$/.test(fileName)) {
            tags.push(`  <link rel="preload" href="/${fileName}" as="font" type="font/ttf" crossorigin />`);
          } else if (/^rb-assets\/geist-latin-wght-normal-.*\.woff2$/.test(fileName)) {
            tags.push(`  <link rel="preload" href="/${fileName}" as="font" type="font/woff2" crossorigin />`);
          }
        }
        return tags.length ? html.replace('</head>', `${tags.join('\n')}\n</head>`) : html;
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), preloadCriticalFonts()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'rb-assets',
    emptyOutDir: true,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
            return 'motion-vendor';
          }
          if (id.includes('node_modules/gsap')) {
            return 'gsap-vendor';
          }
        }
      }
    }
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
