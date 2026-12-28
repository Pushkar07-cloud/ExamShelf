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

      const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      const ordered = [...entries.entries()].sort((a, b) => Number(b[1]) - Number(a[1]) || a[0].localeCompare(b[0]));
      const urlsXml = ordered.map(([routePath, priority]) => (
        `  <url>\n    <loc>${xmlEsc(origin + routePath)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
      )).join('\n');
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf8');

      // Pre-render static HTML snapshots for every clean route so crawlers get unique metadata & content without JS
      const templatePath = path.join(outDir, 'index.html');
      if (!fs.existsSync(templatePath)) return;
      const baseHtml = fs.readFileSync(templatePath, 'utf8');
      const htmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const DEPT_META = {
        mechanical: { title: 'Mechanical Engineering', description: 'ME, Robotics & AI, and Hindi Medium', ids: ['ME', 'RAI', 'ME-Hindi'] },
        computing: { title: 'Computer Engineering', description: 'CSE and Information Technology', ids: ['CSE', 'IT'] },
        electronics: { title: 'Electronics Engineering', description: 'ECE, ENC, IoT, and Electronics', ids: ['ECE', 'ENC', 'IoT', 'ELX'] },
        electrical: { title: 'Electrical Engineering', description: 'EE and Instrumentation Control', ids: ['EE', 'EIC'] },
        civil: { title: 'Civil & Environmental', description: 'Civil and Environmental Engineering', ids: ['CVL', 'ENV'] },
      };
      const BRANCH_NAMES = {
        CSE: 'Computer Science & Engineering',
        IT: 'Information Technology',
        RAI: 'Robotics & Artificial Intelligence',
        ECE: 'Electronics & Communication Engineering',
        ENC: 'Electronics & Computer Engineering',
        IoT: 'Electronics Engineering (IoT)',
        EIC: 'Electronics & Instrumentation Control',
        ELX: 'Electronics Engineering',
        EE: 'Electrical Engineering',
        ME: 'Mechanical Engineering',
        'ME-Hindi': 'Mechanical Engineering (Hindi)',
        CVL: 'Civil Engineering',
        ENV: 'Environmental Engineering',
      };
      const deptByBranch = new Map();
      for (const [dId, d] of Object.entries(DEPT_META)) {
        for (const bId of d.ids) deptByBranch.set(bId, { id: dId, ...d });
      }
      const papersByBranch = new Map();
      const papersByBranchSem = new Map();
      const papersByBranchSemSubj = new Map();
      for (const p of papers) {
        const b = p?.branchId;
        if (!b || b === 'Common') continue;
        if (!papersByBranch.has(b)) papersByBranch.set(b, []);
        papersByBranch.get(b).push(p);
        const sem = Number(p?.semester);
        if (!Number.isInteger(sem) || sem < 0 || sem > 8) continue;
        const bsKey = `${b}\0${sem}`;
        if (!papersByBranchSem.has(bsKey)) papersByBranchSem.set(bsKey, []);
        papersByBranchSem.get(bsKey).push(p);
        const subj = (p?.subject || '').trim();
        if (subj) {
          const bssKey = `${b}\0${sem}\0${subj}`;
          if (!papersByBranchSemSubj.has(bssKey)) papersByBranchSemSubj.set(bssKey, []);
          papersByBranchSemSubj.get(bssKey).push(p);
        }
      }
      const encodePath = (p) => String(p || '').split('/').map((seg) => encodeURIComponent(seg)).join('/');
      const sortedYears = (list) => {
        const ys = [...new Set(list.map((p) => Number(p?.year)).filter((y) => Number.isFinite(y) && y > 0))];
        return ys.sort((a, b) => b - a);
      };
      const renderPage = ({ relHtmlPath, routePath, title, description, noscriptBody }) => {
        const fullUrl = origin + routePath;
        const t = htmlEsc(title);
        const d = htmlEsc(description);
        const u = htmlEsc(fullUrl);
        let html = baseHtml;
        html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${t}</title>`);
        html = html.replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${d}" />`);
        html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, () => `<link rel="canonical" href="${u}" />`);
        html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, () => `<meta property="og:title" content="${t}" />`);
        html = html.replace(/<meta property="og:description" content="[^"]*" \/>/, () => `<meta property="og:description" content="${d}" />`);
        html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, () => `<meta property="og:url" content="${u}" />`);
        html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/, () => `<meta name="twitter:title" content="${t}" />`);
        html = html.replace(/<meta name="twitter:description" content="[^"]*" \/>/, () => `<meta name="twitter:description" content="${d}" />`);
        html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>\n    <main>\n${noscriptBody}\n    </main>\n  </noscript>`);
        const dest = path.join(outDir, relHtmlPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, html, 'utf8');
      };

      const totalPapers = papers.length;
      let renderedCount = 0;

      // /about
      renderPage({
        relHtmlPath: 'about.html',
        routePath: '/about',
        title: 'About & Disclaimer — ExamShelf | YMCA PYQs',
        description: `ExamShelf is an unofficial, student-built archive of ${totalPapers} B.Tech previous year question papers (PYQs) for J.C. Bose University, YMCA Faridabad across 13 branches and Semesters 1–8.`,
        noscriptBody: `      <h1>About ExamShelf — YMCA PYQs</h1>
      <p>Independent, student-built archive of ${totalPapers} previous year B.Tech question papers for J.C. Bose University of Science &amp; Technology, YMCA Faridabad. Free, no ads, offline ready.</p>
      <p><a href="/">Back to all departments</a></p>`,
      });
      renderedCount += 1;

      // /dept/:id
      for (const [dId, dept] of Object.entries(DEPT_META)) {
        const dPapers = dept.ids.flatMap((b) => papersByBranch.get(b) || []);
        const branchItems = dept.ids
          .map((b) => `        <li><a href="/branch/${encodeURIComponent(b)}">${htmlEsc(BRANCH_NAMES[b] || b)} (${htmlEsc(b)}) — ${(papersByBranch.get(b) || []).length} PYQs</a></li>`)
          .join('\n');
        renderPage({
          relHtmlPath: path.join('dept', `${dId}.html`),
          routePath: `/dept/${encodeURIComponent(dId)}`,
          title: `${dept.title} PYQs — YMCA | ExamShelf`,
          description: `Browse ${dPapers.length} previous year B.Tech question papers (PYQs) for ${dept.title} (${dept.ids.join(', ')}) at J.C. Bose University, YMCA Faridabad.`,
          noscriptBody: `      <h1>${htmlEsc(dept.title)} PYQs — YMCA Faridabad</h1>
      <p>${htmlEsc(dept.description)}. ${dPapers.length} previous year question papers available for preview and download.</p>
      <ul>\n${branchItems}\n      </ul>
      <p><a href="/">All departments</a></p>`,
        });
        renderedCount += 1;
      }

      // /branch/:branchId
      for (const b of [...papersByBranch.keys()].sort()) {
        const bName = BRANCH_NAMES[b] || b;
        const bList = papersByBranch.get(b) || [];
        const bSems = [...new Set(bList.map((p) => Number(p?.semester)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 8))].sort((x, y) => x - y);
        const numberedSems = bSems.filter((n) => n >= 1);
        const hasMisc = bSems.includes(0);
        const semRange = numberedSems.length
          ? `Semesters ${numberedSems.join(', ')}${hasMisc ? ' & Misc' : ''}`
          : 'all semesters';
        const dept = deptByBranch.get(b);
        const ys = sortedYears(bList);
        const semItems = bSems
          .map((s) => `        <li><a href="/branch/${encodeURIComponent(b)}/sem/${s}">${htmlEsc(b)} ${s === 0 ? 'Misc' : `Semester ${s}`} PYQs (${(papersByBranchSem.get(`${b}\0${s}`) || []).length} papers)</a></li>`)
          .join('\n');
        renderPage({
          relHtmlPath: path.join('branch', `${b}.html`),
          routePath: `/branch/${encodeURIComponent(b)}`,
          title: `${bName} (${b}) PYQs — YMCA | ExamShelf`,
          description: `Download ${bList.length} ${bName} (${b}) previous year question papers across ${semRange}${ys.length ? ` (${ys[ys.length - 1]}–${ys[0]})` : ''} for J.C. Bose University, YMCA Faridabad.`,
          noscriptBody: `      <nav><a href="/">Home</a>${dept ? ` / <a href="/dept/${encodeURIComponent(dept.id)}">${htmlEsc(dept.title)}</a>` : ''}</nav>
      <h1>${htmlEsc(bName)} (${htmlEsc(b)}) PYQs</h1>
      <p>${bList.length} previous year B.Tech question papers from J.C. Bose University, YMCA Faridabad.</p>
      <ul>\n${semItems}\n      </ul>`,
        });
        renderedCount += 1;
      }

      // /branch/:branchId/sem/:sem
      for (const bsKey of [...papersByBranchSem.keys()].sort()) {
        const [b, s] = bsKey.split('\0');
        const semLabel = s === '0' ? 'Misc' : `Semester ${s}`;
        const bName = BRANCH_NAMES[b] || b;
        const semList = papersByBranchSem.get(bsKey) || [];
        const subjMap = new Map();
        for (const p of semList) {
          const subj = (p?.subject || '').trim();
          if (!subj) continue;
          if (!subjMap.has(subj)) subjMap.set(subj, []);
          subjMap.get(subj).push(p);
        }
        const subjects = [...subjMap.keys()].sort((a, z) => a.localeCompare(z));
        const subjItems = subjects.map((subj) => {
          const base = `/branch/${encodeURIComponent(b)}/sem/${s}`;
          const href = subj.includes('/') ? `${base}?subject=${encodeURIComponent(subj)}` : `${base}/${encodeURIComponent(subj)}`;
          return `        <li><a href="${htmlEsc(href)}">${htmlEsc(subj)} PYQs (${subjMap.get(subj).length})</a></li>`;
        }).join('\n');
        const topSubjs = subjects.slice(0, 6).join(', ');
        renderPage({
          relHtmlPath: path.join('branch', b, 'sem', `${s}.html`),
          routePath: `/branch/${encodeURIComponent(b)}/sem/${s}`,
          title: `${b} ${semLabel} PYQs — ${bName} | ExamShelf`,
          description: `${semList.length} ${bName} (${b}) ${semLabel} previous year question papers covering ${topSubjs}${subjects.length > 6 ? `, and ${subjects.length - 6} more subjects` : ''} at YMCA Faridabad.`,
          noscriptBody: `      <nav><a href="/">Home</a> / <a href="/branch/${encodeURIComponent(b)}">${htmlEsc(bName)}</a></nav>
      <h1>${htmlEsc(b)} ${htmlEsc(semLabel)} PYQs</h1>
      <p>${semList.length} previous year question papers across ${subjects.length} subjects at J.C. Bose University, YMCA Faridabad.</p>
      <ul>\n${subjItems}\n      </ul>`,
        });
        renderedCount += 1;
      }

      // /branch/:branchId/sem/:sem/:subject (skip subjects with '/' which use ?subject=)
      for (const bssKey of [...papersByBranchSemSubj.keys()].sort()) {
        const [b, s, subj] = bssKey.split('\0');
        const semShort = s === '0' ? 'Misc' : `Sem ${s}`;
        const semLabel = s === '0' ? 'Misc' : `Semester ${s}`;
        if (subj.includes('/')) continue;
        if (/[\\:*?"<>|#%]/.test(subj) || subj.endsWith('.') || subj.endsWith(' ') || subj.length > 150) continue;
        const bName = BRANCH_NAMES[b] || b;
        const list = [...(papersByBranchSemSubj.get(bssKey) || [])].sort((a, z) => (Number(z?.year) || 0) - (Number(a?.year) || 0));
        const ys = sortedYears(list);
        const codes = [...new Set(list.map((p) => (p?.courseCode || '').trim()).filter(Boolean))].slice(0, 5);
        const paperItems = list.slice(0, 40).map((p) => {
          const label = [p?.title || subj, p?.courseCode, p?.year].filter(Boolean).join(' · ');
          const href = p?.path ? `/${encodePath(p.path)}` : '#';
          return `        <li><a href="${htmlEsc(href)}">${htmlEsc(label)}</a></li>`;
        }).join('\n');
        renderPage({
          relHtmlPath: path.join('branch', b, 'sem', s, `${subj}.html`),
          routePath: `/branch/${encodeURIComponent(b)}/sem/${s}/${encodeURIComponent(subj)}`,
          title: `${subj} — ${b} ${semShort} PYQs | ExamShelf`,
          description: `Download ${list.length} ${subj} previous year question papers for ${bName} (${b}) ${semLabel}${ys.length ? ` (${ys[ys.length - 1]}–${ys[0]})` : ''}${codes.length ? `, codes: ${codes.join(', ')}` : ''} at J.C. Bose University, YMCA Faridabad.`,
          noscriptBody: `      <nav><a href="/">Home</a> / <a href="/branch/${encodeURIComponent(b)}">${htmlEsc(bName)}</a> / <a href="/branch/${encodeURIComponent(b)}/sem/${s}">${htmlEsc(semLabel)}</a></nav>
      <h1>${htmlEsc(subj)} — ${htmlEsc(b)} ${htmlEsc(semLabel)} PYQs</h1>
      <p>${list.length} previous year question papers from J.C. Bose University, YMCA Faridabad${ys.length ? ` (${ys[ys.length - 1]}–${ys[0]})` : ''}${codes.length ? `. Course codes: ${htmlEsc(codes.join(', '))}` : ''}.</p>
      <ul>\n${paperItems}\n      </ul>`,
        });
        renderedCount += 1;
      }

      console.log(`[seo-prerender] Generated ${renderedCount} static route HTML files.`);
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
