import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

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
          } else if (/^rb-assets\/(geist|jetbrains-mono)-latin-wght-normal-.*\.woff2$/.test(fileName)) {
            tags.push(`  <link rel="preload" href="/${fileName}" as="font" type="font/woff2" crossorigin />`);
          }
        }
        return tags.length ? html.replace('</head>', `${tags.join('\n')}\n</head>`) : html;
      }
    }
  };
}

function inlineMainCss() {
  return {
    name: 'inline-main-css',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx?.bundle;
        if (!bundle) return html;
        return html.replace(
          /<link[^>]+rel="stylesheet"[^>]+href="\/(rb-assets\/index-[^"]+\.css)"[^>]*>\s*/g,
          (match, fileName) => {
            const asset = bundle[fileName];
            if (!asset || asset.type !== 'asset') return match;
            const css = typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString('utf8');
            delete bundle[fileName];
            return `<style>${css}</style>\n`;
          }
        );
      }
    }
  };
}

function injectSwPrecache() {
  let outDir = 'dist';
  let bundleAssets = [];
  return {
    name: 'inject-sw-precache',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    generateBundle(_opts, bundle) {
      bundleAssets = Object.keys(bundle)
        .filter((f) =>
          /^rb-assets\/.*\.(?:js|mjs|css)$/.test(f) ||
          /^rb-assets\/(nugget-almairatype|geist-latin-wght-normal|jetbrains-mono-latin-wght-normal)-.*\.(?:ttf|woff2)$/.test(f)
        )
        .sort()
        .map((f) => `/${f}`);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath) || !bundleAssets.length) return;
      const base = [
        '/',
        '/manifest.webmanifest',
        '/data/papers.json',
        '/assets/examshelf-favicon.svg',
        '/assets/icon-192.png',
        '/assets/pdfjs-wasm/jbig2_nowasm_fallback.js',
        '/assets/pdfjs-wasm/openjpeg_nowasm_fallback.js',
      ];
      const existingBase = base.filter((u) => u === '/' || fs.existsSync(path.join(outDir, u.slice(1))));
      const existingAssets = bundleAssets.filter((u) => fs.existsSync(path.join(outDir, u.slice(1))));
      const merged = [...new Set([...existingBase, ...existingAssets])];
      const hashInput = crypto.createHash('sha256').update(existingAssets.join('|'));
      for (const staticUrl of ['/manifest.webmanifest', '/assets/examshelf-favicon.svg', '/assets/icon-192.png']) {
        const fp = path.join(outDir, staticUrl.slice(1));
        if (fs.existsSync(fp)) hashInput.update(fs.readFileSync(fp));
      }
      const hash = hashInput.digest('hex').slice(0, 8);
      const listCode = `const PRECACHE_URLS = [\n${merged.map((u) => `  '${u}',`).join('\n')}\n];`;
      let src = fs.readFileSync(swPath, 'utf8');
      src = src.replace(/const APP_CACHE = '[^']+';/, `const APP_CACHE = 'ymca-pyq-app-${hash}';`);
      src = src.replace(/const PRECACHE_URLS = \[[\s\S]*?\];/, listCode);
      fs.writeFileSync(swPath, src, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineMainCss(), preloadCriticalFonts(), injectSwPrecache()],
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
