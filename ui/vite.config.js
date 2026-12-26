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
          !/(PdfPreview|pdf\.worker|\/pdf-)/.test(f) &&
          (
            /^rb-assets\/.*\.(?:js|css)$/.test(f) ||
            /^rb-assets\/(nugget-almairatype|geist-latin-wght-normal|jetbrains-mono-latin-wght-normal)-.*\.(?:ttf|woff2)$/.test(f)
          )
        )
        .sort()
        .map((f) => `/${f}`);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath) || !bundleAssets.length) return;
      const base = ['/', '/manifest.webmanifest', '/data/papers.json', '/assets/examshelf-favicon.svg', '/assets/icon-192.png'];
      const existingBase = base.filter((u) => u === '/' || u === '/data/papers.json' || fs.existsSync(path.join(outDir, u.slice(1))));
      const existingAssets = bundleAssets.filter((u) => fs.existsSync(path.join(outDir, u.slice(1))));
      const merged = [...new Set([...existingBase, ...existingAssets])];
      const hashInput = crypto.createHash('sha256').update(existingAssets.join('|'));
      for (const staticUrl of ['/manifest.webmanifest', '/assets/examshelf-favicon.svg', '/assets/icon-192.png']) {
        const fp = path.join(outDir, staticUrl.slice(1));
        if (fs.existsSync(fp)) hashInput.update(fs.readFileSync(fp));
      }
      let src = fs.readFileSync(swPath, 'utf8');
      hashInput.update(src);
      const hash = hashInput.digest('hex').slice(0, 8);
      const listCode = `const PRECACHE_URLS = [\n${merged.map((u) => `  '${u}',`).join('\n')}\n];`;
      src = src.replace(/const APP_CACHE = '[^']+';/, `const APP_CACHE = 'ymca-pyq-app-${hash}';`);
      src = src.replace(/const PRECACHE_URLS = \[[\s\S]*?\];/, listCode);
      fs.writeFileSync(swPath, src, 'utf8');
    },
  };
}

function generateSeoSitemap() {
  let rootDir = '.';
  let outDir = 'dist';
  return {
    name: 'generate-seo-sitemap',
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const origin = 'https://ymca-pyq.pages.dev';
      const dataPath = path.join(rootDir, 'public', 'data', 'papers.json');
      if (!fs.existsSync(dataPath)) return;
      const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      const papers = Array.isArray(raw) ? raw : (raw.papers || []);
      const today = new Date().toISOString().slice(0, 10);
      const depts = ['mechanical', 'computing', 'electronics', 'electrical', 'civil'];
      const entries = new Map();
      const add = (routePath, priority) => {
        if (!entries.has(routePath)) entries.set(routePath, priority);
      };
      add('/', '1.0');
      add('/about', '0.5');
      for (const d of depts) add(`/dept/${encodeURIComponent(d)}`, '0.9');

      const branches = new Set();
      const branchSems = new Set();
      for (const p of papers) {
        const b = p?.branchId;
        if (!b || b === 'Common') continue;
        branches.add(b);
        const sem = Number(p?.semester);
        if (Number.isInteger(sem) && sem >= 0 && sem <= 8) {
          branchSems.add(`${b}\0${sem}`);
          const subj = (p?.subject || '').trim();
          if (subj) {
            const base = `/branch/${encodeURIComponent(b)}/sem/${sem}`;
            const routePath = subj.includes('/')
              ? `${base}?subject=${encodeURIComponent(subj)}`
              : `${base}/${encodeURIComponent(subj)}`;
            add(routePath, '0.6');
          }
        }
      }
      for (const b of [...branches].sort()) add(`/branch/${encodeURIComponent(b)}`, '0.8');
      for (const bs of [...branchSems].sort()) {
        const [b, s] = bs.split('\0');
        add(`/branch/${encodeURIComponent(b)}/sem/${s}`, '0.7');
      }

      const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      const ordered = [...entries.entries()].sort((a, b) => Number(b[1]) - Number(a[1]) || a[0].localeCompare(b[0]));
      const urlsXml = ordered.map(([routePath, priority]) => (
        `  <url>\n    <loc>${xmlEsc(origin + routePath)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
      )).join('\n');
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineMainCss(), preloadCriticalFonts(), injectSwPrecache(), generateSeoSitemap()],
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
