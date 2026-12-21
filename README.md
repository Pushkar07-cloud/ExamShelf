# YMCA PYQ — Complete Technical Reference & AI Handoff Manual

**Made by Pushkar Kataria** · **Live:** https://ymca-pyq.pages.dev · **GitHub:** https://github.com/Pushkar07-cloud/YMCA-PYQ (`main` at `b28e16e`+)

Offline-ready, syllabus-aligned Previous Year Question Papers (PYQ) archive for B.Tech students at **J.C. Bose University of Science and Technology, YMCA (Faridabad)**, paired with a hidden local upload studio at `/admin`. Every indexed End-Sem PDF (`1,636` records totaling `1,654.55 MB`, `1,636` PDF files on disk under `papers/`, `0` duplicates, `0` case-sensitivity mismatches) is served with zero runtime dependency on `dspace-jcboseust.refread.com`.

> **AI Handoff Notice:** This document is the single authoritative technical manual for `YMCA-PYQ`. Read the **Hard Constraints**, **Code Checkpoints**, and **Operational Gotchas** before editing any file — the active stack is **React `19.3.1` + Vite `8.4.5` + pure GPU-composited CSS animations + pure stdlib Python `server.py`** (`App.jsx`: `2,088` lines, `index.css`: `3,199` lines, `server.py`: `859` lines, `scrape_all.py`: `749` lines). `gsap`, `motion`, and legacy vanilla frontend files (`index.html`, `about.html`, `app.js`) have been completely removed.

---

## Table of Contents

1. [Executive Summary & Hard Constraints](#1-executive-summary--hard-constraints)
2. [Quick Start, Build Artifacts & Operational Gotchas](#2-quick-start-build-artifacts--operational-gotchas)
3. [Repository File Tree & Exact Inventory](#3-repository-file-tree--exact-inventory)
4. [System Architecture & Request Flows](#4-system-architecture--request-flows)
5. [Active Frontend Code Checkpoints — `ui/src/App.jsx` (`1,849` lines)](#5-active-frontend-code-checkpoints--uisrcappjsx-1463-lines)
6. [Active Stylesheet Checkpoints — `ui/src/index.css` (`2,993` lines)](#6-active-stylesheet-checkpoints--uisrcindexcss-1904-lines)
7. [React Bits Component Inventory (Active vs Rejected)](#7-react-bits-component-inventory-active-vs-rejected)
8. [Color System & WCAG 2.2 AA/AAA Audit](#8-color-system--wcag-22-aaaaa-audit)
9. [Typography, Variable Fonts & Accessibility Scale](#9-typography-variable-fonts--accessibility-scale)
10. [Motion, Interaction & Mobile Performance Choreography](#10-motion-interaction--mobile-performance-choreography)
11. [Navigation, Search, Tiering & Subject Abbreviations](#11-navigation-search-tiering--subject-abbreviations)
12. [Backend Server Specification — `server.py` (`865` lines)](#12-backend-server-specification--serverpy-602-lines)
13. [Legacy Frontend & Hidden `/admin` Upload Studio](#13-legacy-frontend--hidden-admin-upload-studio)
14. [Archive Data Reference — `data/papers.json`](#14-archive-data-reference--datapapersjson)
15. [Scraper & Normalization Pipeline — `scrape_all.py` (`749` lines)](#15-scraper--normalization-pipeline--scrape_allpy-747-lines)
16. [Installed Global Skills (`56`) & Conflict Resolution](#16-installed-global-skills-56--conflict-resolution)
17. [Chronological Design Evolution Log](#17-chronological-design-evolution-log)
18. [Verification Playbook, CDP Audit Suite & Troubleshooting](#18-verification-playbook-cdp-audit-suite--troubleshooting)

---

## 1. Executive Summary & Hard Constraints

### 1.1 Product Purpose
- **Audience:** B.Tech undergraduates across J.C. Bose University of Science and Technology, YMCA (`JCBOSEUST · Faridabad`).
- **Problem Solved:** University DSpace portals frequently go offline or throttle right before semester exams. `YMCA PYQ` mirrors papers locally into a calm, fast, keyboard- and touch-friendly React 19 SPA organized as **Department → Branch → Semester Folder → Subject Tile → Paper Tile / PDF Preview Modal**.
- **Scope:** `5` balanced engineering departments, `13` visible B.Tech branches (`14` archive buckets including hidden `Common` shared pool), `221` unique normalized subjects (`217` `canonicalKey` buckets), `1,636` indexed End-Sem papers (`1,586` DSpace mirror + `50` unique Google Drive End-Sem PYQs) spanning `2017`–`2026` plus `31` `Unknown`-year archival papers.
- **Independent Operation:** Zero Google Fonts CDN calls, zero external JS/CSS CDNs, zero analytics beacons, zero external PDF URLs required at runtime.

### 1.2 Hard Constraints & Non-Negotiable Rules
1. **Push/deploy only on explicit user request.** Production hosting is Cloudflare Pages project **`ymca-pyq`** (**https://ymca-pyq.pages.dev**); source repo is **`Pushkar07-cloud/YMCA-PYQ`** (`main`). Always ignore Cloudflare preview hash links (`<hash>.ymca-pyq.pages.dev`) when sharing the main URL.
2. **Strict workspace isolation.** Never read-modify-write `/Users/pushkarkataria07/Desktop/PYQRAI`. That is a separate Robotics & AI-only project even if files from it are open in the user's editor.
3. **Zero `"admin"` mentions in public student UI.** `ui/src/**` must return `0` matches for `grep -rni "admin"`. The hidden studio lives exclusively at `/admin` backed by `admin.html`, `admin.js`, `styles.css`, and `theme.js`. Never store plaintext admin passcodes in the repo — hashes live solely in gitignored `admin_config.json` (`0600`).
4. **Preserve attribution & official crest.** Keep `Made by Pushkar Kataria` (`Robotics & AI · 3rd Year (2028 Batch)`) on the footer and `/about`, and keep `/assets/jcbust-logo.png` + `/assets/jcbust-logo.webp` (official J.C. Bose YMCA crest).
5. **Real unmodified React Bits components (adapted only where explicitly optimized).** Components originate from `/Users/pushkarkataria07/.gemini/config/skills/react-bits/scripts/rb-add.mjs`; `TextType` and `FlipCard` were converted to pure CSS animations to eliminate `gsap` and `motion`.
6. **Do NOT re-introduce rejected components or rejected light palettes.** Every entry in [Section 7.2](#72-rejected--unused-react-bits-components) and [Section 8.3](#83-rejected-light-palettes-do-not-reuse) was tested live in the browser and explicitly rejected by the user.
7. **Keep the `Common` bucket hidden as a landing card, and keep Semester 1 & Semester 2 unified.** Every non-`Common` branch displays all Sem 1 (`86` papers) and Sem 2 (`75` papers) papers together in one list (no hidden `Other Branches` split), with own-branch papers sorted first and highlighted (`Your branch`) plus a concise note explaining shared first-year papers. Sem 3–8 keep the subject-level `Branch Papers` / `Other Branches` toggle.
8. **Keep `RAI` under Mechanical Engineering** and **`EIC` under Electrical Engineering** inside `DEPARTMENTS` in `ui/src/App.jsx`.
9. **Keep clean History API URLs (no `#/`).** Legacy `#/...` URLs are automatically upgraded via `history.replaceState`. Subjects containing `/` (e.g. `CAD / CAM`) pass via `?subject=` query parameter.
10. **Respect `data/papers.json` audit overrides.** Do not blindly overwrite `data/papers.json` from live DSpace without re-applying the Page-1 PDF OCR overrides, Google Drive End-Sem additions (`+50` unique PDFs), cross-branch reroutes, duplicate removals, rotated PDFs, and `Misc` (`semester: 0`) classifications.

### 1.3 Live Invariants
| Metric | Value on Disk | Notes for Future AI |
| --- | ---: | --- |
| `len(data.papers)` | `1,636` | Exact 1:1 parity with `data.totalPapers` and disk PDFs |
| `data.totalPapers` (top-level JSON field) | `1,636` | Synced with `len(data.papers)` |
| `sum(b.paperCount for b in data.branches)` | `1,636` | Matches `len(data.papers)` across all 14 buckets |
| PDF files under `papers/` on disk | `1,636` | `19` byte-identical unindexed duplicates removed |
| `adminUploads` (`uploadedByAdmin: true`) | `0` | All `1,636` records originate from DSpace mirror + Drive End-Sem audit |
| `uniqueSubjects` / `uniqueCanonicalKeys` | `221` / `217` | Normalized across all 14 buckets |
| Total indexed PDF bytes | `1,734,925,913` B | `1,654.55 MB` (`~1.62 GiB`) |
| `grep -rni "admin" ui/src/` | `0` matches | Must remain clean on every edit |

---

## 2. Quick Start, Build Artifacts & Operational Gotchas

### 2.1 Commands
```bash
# 1. Start the local HTTP server (serves ui/dist/, PDFs, /api/*, and hidden /admin)
cd /Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ
python3 -u server.py --host 127.0.0.1 --port 8787

# 2. Override the local /admin passcode via CLI (writes salted PBKDF2 hash to admin_config.json)
python3 server.py --set-password "your-new-passcode"

# 3. Rebuild the React 19 + Vite production bundle (takes effect live; no server restart required)
cd /Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ/ui
PATH="/usr/local/bin:$PATH" npm run build

# 4. Run Vite dev server (proxies /data, /papers, /assets, /api to 127.0.0.1:8787)
cd /Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ/ui
PATH="/usr/local/bin:$PATH" npm run dev
```

### 2.2 Live Routes
| URL | Served Handler / File | Purpose |
| --- | --- | --- |
| `http://127.0.0.1:8787/` | `ui/dist/index.html` | Primary Student Portal SPA (Home: 5 departments) |
| `http://127.0.0.1:8787/dept/:deptId` | SPA History route | Branch list inside a department (`mechanical`, `computing`, `electronics`, `electrical`, `civil`) |
| `http://127.0.0.1:8787/branch/:branchId` | SPA History route | Semester folder grid (`Folder` component, lazy-loaded) for a branch |
| `http://127.0.0.1:8787/branch/:branchId/sem/:s` | SPA History route | Unified Sem 1–2 list (own-branch first) or core/elective subject tiles (Sem 3–8) |
| `http://127.0.0.1:8787/branch/:branchId/sem/:s/all` | SPA History route | All papers flat tile grid inside a semester |
| `http://127.0.0.1:8787/branch/:branchId/sem/:s?subject=<name>` | SPA History route | Subject view (`?subject=` safely handles literal `/` such as `CAD / CAM`) |
| `http://127.0.0.1:8787/about` | `ui/dist/index.html` | Architectural About card, stats strip, Pushkar Kataria attribution |
| `http://127.0.0.1:8787/admin` (or `/admin/`) | `admin.html` | Hidden local admin studio (login, upload PDF, manage/delete, change passcode) |
| `http://127.0.0.1:8787/rb-assets/*` | `ui/dist/rb-assets/*` | Bundled JS, lazy CSS chunks, and self-hosted variable fonts (`immutable`) |
| `http://127.0.0.1:8787/data/papers.json` | `data/papers.json` | Master paper catalog (gzipped, `ETag`/`304`, `max-age=3600` on CF Pages) |
| `http://127.0.0.1:8787/papers/...` | `papers/...` | Local PDFs with HTTP `Range` (`206 Partial Content`) support |
| `http://127.0.0.1:8787/assets/jcbust-logo.webp` | `assets/jcbust-logo.webp` | Optimized `64×66` (`2.7 KB`) university crest (`png` fallback + favicon) |
| `http://127.0.0.1:8787/api/health` | `server.py` JSON | Server health probe |
| `http://127.0.0.1:8787/api/admin/status` | `server.py` JSON | Returns auth status + config state |
| `http://127.0.0.1:8787/README.md` | Blocked (`404`) | Excluded from HTTP serving alongside `server.py`, `scrape_all.py`, `admin_config.json` |

### 2.3 Latest Verified Production Build (`ui/dist/`, `vite v8.4.5`, `35` modules, `117ms`)
| File | Disk Size | Notes |
| --- | ---: | --- |
| `ui/dist/index.html` | `70.9 KB` (`14.16 kB` gz) | SPA shell with **inlined main CSS**, **inlined SHA-256 theme-init script**, `og:site_name="YMCA PYQ"`, `canonical`, and `Geist` + `Nugget` font preloads |
| `ui/dist/_headers` | `537 B` | Cloudflare Pages cache + security headers (`immutable` `/rb-assets/*`, `30d` `/assets/*`, `no-cache` HTML) |
| `ui/dist/robots.txt` | `56 B` | Allows `/`, disallows `/api/` and `/admin` |
| `ui/dist/assets/jcbust-logo.webp` | `2.7 KB` (`2,768 B`) | `64×66` alpha WebP served via `<picture>` (`-99.3%` vs original `390 KB` PNG) |
| `ui/dist/assets/jcbust-logo.png` | `27.8 KB` | `124×128` PNG fallback + favicon |
| `ui/dist/rb-assets/index-bsMqpIUZ.js` | `116.7 KB` (`37.18 kB` gz) | App bundle (no `gsap`, no `motion`) |
| `ui/dist/rb-assets/react-vendor-C3c38EsY.js` | `217.9 KB` (`67.88 kB` gz) | Split React `19.3.1` + ReactDOM |
| `ui/dist/rb-assets/BorderGlow-Dzho16hA.js` + `.css` | `3.6 KB` + `5.8 KB` | Lazy chunk (`1.75 kB` + `1.23 kB` gz; desktop card glow) |
| `ui/dist/rb-assets/Folder-Bo5rjluV.js` + `.css` | `37.4 KB` + `6.9 KB` | Lazy chunk (`14.48 kB` + `1.69 kB` gz; not loaded on `/`) |
| `ui/dist/rb-assets/SpecularButton-Bywn9I0y.js` + `.css` | `9.1 KB` + `1.4 KB` | Lazy chunk (`3.94 kB` + `0.61 kB` gz; desktop modal only) |
| `ui/dist/rb-assets/geist-latin-wght-normal-BgDaEnEv.woff2` | `29.4 KB` | Preloaded variable Geist `100–900` Latin |
| `ui/dist/rb-assets/geist-latin-ext-wght-normal-DC-KSUi6.woff2` | `16.5 KB` | Variable Geist `100–900` Latin-ext |
| `ui/dist/rb-assets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2` | `40.4 KB` | Variable JetBrains Mono `100–800` Latin |
| `ui/dist/rb-assets/jetbrains-mono-latin-ext-wght-normal-DBQx-q_a.woff2` | `15.2 KB` | Variable JetBrains Mono `100–800` Latin-ext |
| `ui/dist/rb-assets/nugget-almairatype-GXQpihc2.ttf` | `20.2 KB` | Preloaded self-hosted `Nugget` (*personal use only*; swap for OFL/licensed font before commercial use) |

**Total initial JS on `/`:** `106.8 kB` gz (down from `213.8 kB` gz, **`-50%`**).

**Lighthouse (measured via clean headless Brave, `b28e16e`):**
- **Local Mobile:** **`100 / 100 / 100 / 100 / 100`** (`FCP 0.8s`, `LCP 0.8s`, `TBT 20ms`, `CLS 0`, `SI 1.2s`)
- **Local Desktop:** **`100 / 100 / 100 / 100 / 100`** (`FCP 0.4s`, `LCP 0.4s`, `TBT 0ms`, `CLS 0`, `SI 0.4s`)
- **Live Mobile (`ymca-pyq.pages.dev`):** **`99 / 100 / 100 / 100`** (`FCP 1.0s`, `LCP 1.0s`, `TBT 110ms`, `CLS 0`, `SI 1.5s`)
- **Live Desktop (`ymca-pyq.pages.dev`):** **`100 / 100 / 100 / 100`** (`FCP 0.5s`, `LCP 0.5s`, `TBT 0ms`, `CLS 0`, `SI 0.6s`)
- **Insights (both local & live):** `render-blocking-insight: score=1`, `cache-insight: score=1`, `image-delivery-insight: score=1`, `unused-css-rules: score=1`, `errors-in-console: score=1`, `unused-javascript`: `29–33 KiB` (`react-vendor` only). *(Note: live `agentic-browsing` reads `50` solely because Cloudflare Pages returns SPA `200` HTML for `/llms.txt` and `/.well-known/ai-catalog.json` rather than `404`. Running DevTools Lighthouse in a non-Incognito window can also report extension `Unchecked runtime.lastError` messages unrelated to app code.)*

**Server notes:** `server.py` implements **`do_HEAD`**, cached **gzip compression**, **`Vary: Accept-Encoding`**, **`ETag` / `304 Not Modified`**, **`font/ttf` MIME**, strict allowlist SPA routing (`/`, `/about`, `/dept/*`, `/branch/*`), **`script-src 'self' 'sha256-vqOD6lwyqPfttcTfy6R1ZoqKcKAynkb3cRw5Cs4X8vA='`** CSP, `immutable` `/rb-assets/*`, 30-day `/assets/*`, `no-cache` HTML, and `Permissions-Policy`. All `1,636 / 1,636` PDF paths match exact disk case.

### 2.4 Operational Gotchas (Learned the Hard Way)
1. **Surviving `server.py` process (`Errno 48`):** A background `python3 server.py` process typically owns `127.0.0.1:8787`. It reads `ui/dist/` live from disk per request — after `npm run build`, do **not** try to spawn a second server; the existing process serves the new build immediately.
2. **Fonts & bundled assets MUST live in `ui/src/assets/`:** `server.py` line `301` only maps `/rb-assets/*` to `ui/dist/rb-assets/*`. Assets placed inside `ui/public/fonts/` return `404` because non-`/rb-assets/` URLs resolve against the repo root rather than `ui/dist/`. Reference font files with relative `url("./assets/fonts/...")` inside `ui/src/index.css` so Vite hashes and emits them into `ui/dist/rb-assets/`.
3. **Node path in zsh:** Default non-login shells may not include `/usr/local/bin` where `node v22.17.0` lives (required for `npm run build` and native `WebSocket` in CDP verification scripts). Always prefix with `PATH="/usr/local/bin:$PATH"`.
4. **HTTP `HEAD` returns `501`:** Python's `PYQHandler` implements `do_GET`, `do_POST`, and `do_DELETE` only — `curl -sI` returns `501 Unsupported method ('HEAD')`. Always test headers with `curl -s -D - -o /dev/null <url>`.
5. **Browser caching:** `server.py` returns `Cache-Control: no-store` for `.html`, `.js`, `.css`, `.json`, and JSON APIs, and `public, max-age=3600` for PDFs/fonts/images. Tell the user to hard-refresh (`Cmd+Shift+R`) if an already-open tab displays cached assets.
6. **WebGL context cap (~16/page):** Chromium drops the oldest WebGL context past ~16 active contexts. This app mounts at most **`2`** WebGL contexts simultaneously on desktop (`LetterGlitch` `1` + `SpecularButton` inside the open PDF modal `1`) and **`1`** lightweight context on phones/tablets (`LetterGlitch` at `dpr: 1`, `fontSize={15}`, `spacing={0.85}`). **`0`** WebGL contexts mount under `prefers-reduced-motion: reduce`. Never mount `SpecularButton` on repeating PDF tiles.
7. **Headless Brave WebGL flags:** When automating visual QA with Brave, pass `--headless=new --disable-gpu-sandbox --use-gl=angle --use-angle=swiftshader-webgl --enable-webgl --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Wait `250ms` after closing Brave before `fs.rmSync` on its temporary profile dir (`ENOTEMPTY` race fix).
8. **`colorjs.io` achromatic hue guard:** Pure white (`#ffffff`) and exact greys return `oklch.h === null` (or `NaN`). Always guard `.toFixed(1)` with `h == null || Number.isNaN(h) ? 'none' : h.toFixed(1)`.
9. **Node ESM imports inside `accessible-color-system`:** Run palette scripts from inside `/Users/pushkarkataria07/.gemini/config/skills/accessible-color-system/` so bare imports (`colorjs.io`, `@radix-ui/colors`, `@adobe/leonardo-contrast-colors`) resolve cleanly without polluting `ui/package.json`.
10. **Keep `ui/package.json` lean:** Never install color audit libraries, icon packs, or animation toolkits unless an active React Bits component requires them (`three` was intentionally removed when `BlobCursor` was dropped).

---

## 3. Repository File Tree & Exact Inventory

### 3.1 Directory Layout
```text
/Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ/
├── .gitignore                 # 61 B — ignores .DS_Store, admin_config.json, __pycache__/, *.pyc, papers/, data/
├── README.md                  # This encyclopedic reference manual (HTTP 404 blocked)
├── server.py                  # 602 lines (24,302 B) — stdlib HTTP server, Range PDFs, /api/admin/* (HTTP 404 blocked)
├── scrape_all.py              # 747 lines (42,713 B) — DSpace mirror crawler & subject normalizer (HTTP 404 blocked)
├── admin_config.json          # 297 B — PBKDF2 admin hash + HMAC secret, chmod 0600 (HTTP 404 blocked)
├── admin.html                 # 200 lines (9,736 B) — hidden /admin studio HTML
├── admin.js                   # 497 lines (18,453 B) — hidden /admin studio logic
├── styles.css                 # 2,804 lines (64,872 B) — stylesheet loaded by admin.html
├── theme.js                   # 220 lines (8,644 B) — theme switcher loaded by admin.html
├── assets/
│   ├── jcbust-logo.png        # Official J.C. Bose YMCA crest (124×128 fallback + favicon)
│   └── jcbust-logo.webp       # Optimized 64×66 alpha WebP (2,768 B)
├── data/
│   └── papers.json            # Master index: 14 branches, 1,636 indexed End-Sem papers
├── papers/                    # 14 branch folders, 1,636 PDF files on disk (1:1 parity)
│   ├── CSE/  CVL/  Common/  ECE/  EE/  EIC/  ELX/
│   └── ENC/  ENV/  IT/  IoT/  ME/  ME-Hindi/  RAI/
└── ui/                        # ACTIVE React 19 + Vite 8.4.5 Student Portal (zero gsap/motion)
    ├── index.html             # 25 lines — inline SHA-256 theme script, OG/canonical metadata
    ├── vite.config.js         # 75 lines — inlineMainCss(), preloadCriticalFonts(), react-vendor chunk
    ├── package.json           # react 19.3.1, react-dom 19.3.1, vite 8.4.5, @vitejs/plugin-react 6.3.1
    ├── package-lock.json
    ├── public/                # Static root copies: _headers, robots.txt, assets/
    ├── dist/                  # Production build served live by server.py & synced to CF Pages
    │   ├── index.html         # 70.9 KB (14.16 kB gz) — inlined CSS + font preloads
    │   └── rb-assets/         # Hashed JS, lazy component chunks, and 5 self-hosted fonts
    └── src/
        ├── main.jsx           # 10 lines — StrictMode mount
        ├── App.jsx            # 2,088 lines — student portal SPA
        ├── index.css          # 3,199 lines — fonts, tokens, layout, CSS keyframes, responsive rules
        ├── assets/fonts/      # 4 variable WOFF2 files (Geist + JetBrains Mono) + Nugget TTF
        └── components/        # 9 active components (Folder/BorderGlow/SpecularButton lazy-split)
```

### 3.2 `ui/package.json` & `ui/vite.config.js` (Exact Latest Versions)
```json
{
  "name": "ymca-pyq-ui",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^6.3.1",
    "vite": "^8.4.5"
  }
}
```
`gsap`, `motion`, `react-router-dom`, and all 24 unused React Bits components were removed. `npm outdated` is empty; `npm audit`: **`0 vulnerabilities`**.

`ui/vite.config.js` configures:
- `plugins: [react(), inlineMainCss(), preloadCriticalFonts()]`
  - `inlineMainCss()` inlines `rb-assets/index-*.css` into `<style>` inside `dist/index.html` and deletes the orphaned CSS file (eliminates render-blocking CSS).
  - `preloadCriticalFonts()` injects `<link rel="preload" as="font" ... crossorigin />` for hashed `Geist` (`.woff2`) and `Nugget` (`.ttf`).
- `base: '/'`
- `build: { outDir: 'dist', assetsDir: 'rb-assets', emptyOutDir: true, cssCodeSplit: true }`
- Single `react-vendor` manual chunk
- Dev proxy forwarding `/data`, `/papers`, `/assets`, and `/api` → `http://127.0.0.1:8787`

### 3.3 `ui/index.html` (`25` lines) & `ui/src/main.jsx` (`10` lines)
- `ui/index.html`: `<html lang="en" data-theme="dark">`, responsive viewport without zoom lock (preserves WCAG 1.4.4 pinch-zoom), `og:site_name` / `application-name` = `YMCA PYQ`, `canonical` = `https://ymca-pyq.pages.dev/`, `<meta name="author" content="Pushkar Kataria" />`, `<meta name="theme-color" content="#0c0e12" id="metaThemeColor" />`, favicon `/assets/jcbust-logo.png`, **inlined single-line theme-init `<script>`** locked to CSP `'sha256-vqOD6lwyqPfttcTfy6R1ZoqKcKAynkb3cRw5Cs4X8vA='`, and **zero Google Fonts `<link>` tags**.
- `ui/src/main.jsx`: Imports `StrictMode`, `createRoot`, `./index.css`, and `App`, mounting into `#root`.

### 3.4 `.gitignore`
```gitignore
.DS_Store
admin_config.json
__pycache__/
*.pyc
papers/
data/
```
Large PDFs (`papers/`), index (`data/`), and local admin secrets (`admin_config.json`) are intentionally git-ignored.

### 3.5 `ui/src/components/` Exact File Inventory
**Nested component directories:**
- `LetterGlitch.jsx` (`940` lines) + `LetterGlitch.css` (`14` lines) — **ACTIVE** *(desktop background, omit `backgroundColor` prop so canvas stays transparent!)*
- `FlipCard.jsx` (`270` lines) + `FlipCard.css` (`124` lines) — **ACTIVE** *(44×44 3D flipping Moon/Sun coin theme toggle)*
- `Waves/`: `Waves.jsx` (`719` lines), `Waves.css` (`13` lines) — unused/replaced by `LetterGlitch`
- `RubberSegment/`: `RubberSegment.jsx` (`371` lines), `RubberSegment.css` (`125` lines) — unused/replaced by `FlipCard`
- `SquishSwitch/`: `SquishSwitch.jsx` (`199` lines), `SquishSwitch.css` (`106` lines) — unused/replaced by `RubberSegment` → `FlipCard`
- `Counter/`: `Counter.jsx` (`533` lines), `Counter.css` (`110` lines) — **ACTIVE**
- `FadeContent/`: `FadeContent.jsx` (`378` lines) — unused/removed from `/#/about` (eliminated nested GSAP delay)
- `AnimatedContent/`: `AnimatedContent.jsx` (`214` lines) — unused/replaced by single-engine `motion/react` transitions
- `BlurText/`: `BlurText.jsx` (`397` lines) — unused/rejected
- `ClickSpark/`: `ClickSpark.jsx` (`420` lines) — unused/rejected
- `CountUp/`: `CountUp.jsx` (`444` lines) — unused/replaced by `Counter`
- `Crosshair/`: `Crosshair.jsx` (`442` lines) — unused/rejected
- `DecryptedText/`: `DecryptedText.jsx` (`594` lines) — unused/rejected
- `DotField/`: `DotField.jsx` (`651` lines), `DotField.css` (`14` lines) — unused/replaced by `Waves`
- `Magnet/`: `Magnet.jsx` (`240` lines) — unused/rejected

**Flat component files:**
- `PillNav.jsx` (`860` lines) + `PillNav.css` (`460` lines) — **ACTIVE**
- `Folder.jsx` (`1,932` lines) + `Folder.css` (`352` lines) — **ACTIVE**
- `SpotlightCard.jsx` (`288` lines) + `SpotlightCard.css` (`51` lines) — **ACTIVE**
- `BorderGlow.jsx` (`183` lines) + `BorderGlow.css` (`153` lines) — **ACTIVE**
- `SpecularButton.jsx` (`455` lines) + `SpecularButton.css` (`81` lines) — **ACTIVE (modal only)**
- `BlobCursor.jsx` (`861` lines) + `BlobCursor.css` (`12` lines) — unused/rejected (`three` removed)
- `CursorGrid.jsx` (`596` lines) + `CursorGrid.css` (`21` lines) — unused/replaced by `DotField` → `Waves`
- `GhostCursor.jsx` (`946` lines) + `GhostCursor.css` (`14` lines) — unused/rejected
- `GlareHover.jsx` (`290` lines) + `GlareHover.css` (`48` lines) — unused/rejected
- `GlowCursor.jsx` (`953` lines) + `GlowCursor.css` (`23` lines) — unused/rejected
- `Noise.jsx` (`289` lines) + `Noise.css` (`36` lines) — unused/rejected
- `Ribbons.jsx` (`526` lines) + `Ribbons.css` (`12` lines) — unused/rejected
- `ShinyText.jsx` (`364` lines) + `ShinyText.css` (`21` lines) — unused/rejected
- `SplashCursor.jsx` (`1,019` lines) + `SplashCursor.css` (`15` lines) — unused/rejected
- `SplitFlapText.jsx` (`410` lines) + `SplitFlapText.css` (`400` lines) — unused/rejected
- `StarBorder.jsx` (`578` lines) + `StarBorder.css` (`54` lines) — unused/rejected
- `SwarmCursor.jsx` (`947` lines) + `SwarmCursor.css` (`21` lines) — unused/rejected

---

## 4. System Architecture & Request Flows

```mermaid
flowchart TD
  Browser["Browser (Desktop / Tablet / Phone)"]
  Server["server.py (127.0.0.1:8787, Python stdlib)"]
  SPA["ui/dist/index.html + /rb-assets/* (React 19 + Vite)"]
  Admin["admin.html + admin.js + styles.css + theme.js"]
  Index["data/papers.json (1,586 indexed papers)"]
  PDFs["papers/<branchId>/Sem_<sem>/<subject>/*.pdf"]
  Cfg["admin_config.json (chmod 0600, PBKDF2 + HMAC)"]
  Blocked["404 Blocked: server.py, scrape_all.py, README.md, admin_config.json"]

  Browser -->|"GET / or /about"| Server
  Browser -->|"GET /rb-assets/*"| Server
  Browser -->|"GET /data/papers.json"| Server
  Browser -->|"GET /papers/* (Range)"| Server
  Browser -->|"GET /admin"| Server
  Browser -->|"POST/DELETE /api/admin/*"| Server

  Server --> SPA
  Server --> Admin
  Server --> Index
  Server --> PDFs
  Server --> Cfg
  Server -.-> Blocked
```

### 4.1 Student Portal Route Hierarchy
```mermaid
flowchart LR
  Home["#/ (5 Balanced Departments)"] --> Dept["#/dept/:deptId (Branches)"]
  Dept --> Branch["#/branch/:branchId (Folder Grid)"]
  Branch --> Sem["#/branch/:branchId/sem/:s (Subjects + Shared Sem 1-2)"]
  Sem --> Subject["#/branch/:branchId/sem/:s/:subject (Branch | Other Branches)"]
  Sem --> All["#/branch/:branchId/sem/:s/all (Flat Paper Tiles)"]
  Sem --> Other["#/branch/:branchId/sem/:s/other (Cross-branch Match)"]
  Home --> About["#/about (About Card)"]
  Home --> Search["Query in #searchInput (Live Filtered Results)"]
  Subject --> Modal["PDF Preview Modal (iframe + SpecularButton)"]
  All --> Modal
  Search --> Modal
```

### 4.2 Layer Stack (`z-index`)
- `z-index: 0`: `.rb-bg-layer` (`Waves` WebGL2 canvas on desktop) or `.static-grid-fallback` (repeating CSS `-12deg` lines, `0%` GPU on phone/tablet/reduced motion). Always `pointer-events: none`.
- `z-index: 1`: `.app-shell` (full page layout with `overflow-x: clip` to prevent horizontal overflow while preserving sticky navbar).
- `z-index: 40`: `.navbar` (sticky top frosted obsidian/zinc shelf holding crest, `PillNav`, and `SquishSwitch`).
- Modal & mobile dock sit above content layers; `body.modal-open` locks background scroll when the PDF preview modal is open.

---

## 5. Active Frontend Code Checkpoints — `ui/src/App.jsx` (`1,463` lines)

### 5.1 Line-by-Line Map
| Lines | Symbol / Section | Detailed Responsibility |
| --- | --- | --- |
| `1–10` | Imports | React hooks (`useCallback`, `useEffect`, `useMemo`, `useRef`, `useState`), `AnimatePresence` + `motion` from `motion/react`, and all **8** active React Bits components (`LetterGlitch`, `PillNav`, `FlipCard`, `Folder`, `SpotlightCard`, `BorderGlow`, `SpecularButton`, `Counter`) — zero `gsap` runtime imported! |
| `14–50` | `DEPARTMENTS` | Ordered 5-department definition array (see table in §5.2). Keeps `RAI` under `mechanical` and `EIC` under `electrical`. Descriptions omit trailing periods |
| `52–99` | Inline SVG Icons | Minimal geometric line icons: `ArrowIcon`, `BackIcon`, `SunIcon`, `MoonIcon`, `CheckIcon`, `SearchIcon`, `GridIcon`, `InfoIcon` |
| `100–176` | Utility Helpers | `encodePath`, `normAlpha`, `levenshtein`, `isRedundantTitle`, `uniqueCourseCodes`, `formatBytes`, `semLabel`, `semShort`, `getDept`, `getDeptForBranch`, `yearSummary` |
| `177–211` | `parseRoute(pathname, hash)` | Parses `/about` and hash routes `#/`, `#/about`, `#/dept/:id`, `#/branch/:id`, `#/branch/:id/sem/:s`, `/other`, `/all`, `/:subject` into structured route state |
| `212–230` | `buildHash(r)` | Serializes structured route object back to canonical hash URL |
| `231–284` | `SUBJECT_ABBREV` | `51` normalized lowercase subject-name → short folder label mappings (listed verbatim in §11.5) |
| `285–299` | `subjectAbbrev(name)` | Strips parenthetical qualifiers, checks `SUBJECT_ABBREV`, then synthesizes clean acronym/short token for `Folder` preview sheets (`ML`, `DSP`, `P&S`, `CAD`, etc.) |
| `300–308` | `triggerDownload(href, filename)` | Creates transient `<a download>` element for desktop modal `SpecularButton` PDF downloads |
| `309–328` | `App()` State & Refs | All primary React states and refs (cataloged in §5.3) |
| `329–332` | Theme Color Derived Values | `isLight`, `accent` (`#0055a4` light / `#6cb4fe` dark), `spotColor` (`rgba(0,85,164,0.09)` light / `rgba(108,180,254,0.20)` dark) |
| `333–362` | Responsive / FX Gate | `isCompact` (`max-width: 960px` or coarse pointer), `finePointer`, `reducedMotion`, listeners cleanup, and **`useDesktopFx = finePointer && !isCompact && !reducedMotion`** |
| `364–379` | Theme Sync & Data Fetch | Sets `data-theme`, updates `#metaThemeColor` (`#ededef` / `#0c0e12`), persists `ymca-pyq-theme` in `localStorage`, fetches `/data/papers.json` |
| `380–391` | Background Click Isolation | `document.body.addEventListener('pointerdown', blockBgClick)` guard preventing stray background interactions from leaking into interactive cards/folders |
| `392–404` | `popstate` Handler | Syncs route on Back/Forward AND **clears `query`, `searchOpen`, `searchAllBranches`, `branchFilters`, `showElectives`** so Search never sticks active across navigation |
| `405–420` | Folder Dwell Cleanup | Clears `folderHoverTimerRef` on route change and scroll events |
| `421–444` | Modal & Keyboard Shortcuts | Toggles `body.modal-open`, focuses `modalCloseRef`, binds `Escape` (closes modal or clears search) and `/` (focuses `#searchInput`) |
| `445–494` | Data Indexes & Matching | Memoized `indexes` (`branchMap`, `papersByBranch`, `papersByKey`), `branchPapers`, `branchSemesters`, and `getOtherPapers(bId, sem)` (matches `canonicalKey` across other branches + pulls Sem 1–2 `Common` pool) |
| `495–542` | Navigation Actions | `navigate`, `goHome`, `openAbout`, `openSearch` (sets `pendingSearchFocusRef`, smooth scrolls up if `scrollY > 120`, focuses `#searchInput`), `goUpOneLevel` |
| `543–568` | Derived Route Flags & PillNav | `hasQuery`, `isAbout`, `activeDept`, `activeBranch`, `isHome`, `isWide`, `navActiveHref`, `pillItems` (`Departments`, `Search`, `About`), `handleNavClick`, `toggleBranchFilter` |
| `569–603` | Card Frame Renderers | `renderCardFrame` (`SpotlightCard` on desktop, plain `.rb-spot-card` fallback otherwise) and `renderGlowCard` (`BorderGlow` on desktop with calibrated light/dark opacity) |
| `604–641` | `renderPaperCards(list)` | PDF tile grid with CSS `.btn-download-desktop` and `.btn-download-mobile` (**zero WebGL buttons on repeating tiles**) |
| `642–676` | `renderFilterPills(rawList)` | Multi-select branch checkbox pills (`All` + individual branch checkboxes with `.check-box` high-contrast tick) |
| `677–703` | Header Copy | Dynamic `headerTitle` and `headerSub` per route with strict singular/plural grammar (`1 subject`, `1 paper`) |
| `704–738` | Error & `/#/about` Views | Data load error panel; `/#/about` view inside `.about-wrap` with `< Back to departments` **outside and above** `.about-shell`, seal eyebrow inside card, one-paragraph editorial copy, `FadeContent` facts strip (`13` / `Sem 1–8` / `1,586`), `Made by Pushkar Kataria` |
| `739–788` | Search Results View | Scored full-text matching across subjects/titles/codes/branches/years, branch filter pills, `Show more` chunk pagination (`90` per step) |
| `789–912` | Branch Overview (`Folder` Grid) | Renders real React Bits `Folder` cards per semester with **`170ms` stationary `<6px` pointer dwell** (`scheduleFolderDwell`, `handleFolderMove`, `handleFolderLeave`), `S1..S8` / `MISC` tab labels, real short subject names (`ML`, `DSP`, `CAD`) on preview sheets |
| `913–1025` | Semester & Subject Views | `renderSubjCard` (`3-col` tile grid), core/elective split toggle when `>8` subjects, Sem 1–2 `Shared Subjects` section, and subject-level `Branch Papers | Other Branches` segmented switcher |
| `1026–1087` | Department & Home Views | `activeDept` renders branch cards via `renderGlowCard` (`shortCode` chip + `Sem X–Y` top, `N paper(s)` bottom); Home renders balanced 5-department grid (`N branches` / `N papers` top, **no `01`–`05` index badges**) |
| `1088–1090` | Transition Keys | **`pageKey`** (excludes `hasQuery` so typing never unmounts `#searchInput`!) and **`bodyKey`** (includes `hasQuery` so body transitions smoothly between browse and search results) |
| `1091–1224` | `pageHeaderNode` | Breadcrumbs, masthead eyebrow (`J.C. Bose University of Science & Technology, YMCA`), `headerTitle`, `headerSub`, `SpotlightCard` stats card (static `5` & `13`, React Bits **`Counter`** animating ONLY `1,586`), search bar with `onBlur` clearing `searchOpen` only when query empty & focus leaves `.search-row` |
| `1225–1240` | `pageBodyNode` | Wraps `bodyContent` in `AnimatedContent` keyed by `bodyKey` (disabled cleanly when `reducedMotion`) |
| `1260–1294` | Background Layer | `useDesktopFx ? <LetterGlitch .../> : <div className="static-grid-fallback" />` *(must omit `backgroundColor` prop!)* |
| `1274–1330` | Header (`<header className="navbar">`) | Circular `38px` crest + `YMCA PYQ` / `JCBOSEUST`, `PillNav` (`size="md"`), right slot = `.theme-switch-wrap` with decorative `MoonIcon` + **`SquishSwitch`** + `SunIcon` (no duplicate Search button) |
| `1331–1353` | Main Stage | `AnimatePresence mode="wait" initial={false}` wrapping `motion.div` keyed by `pageKey` (`pageHeaderNode` + `pageBodyNode`) |
| `1354–1390` | 3-Column Editorial Footer | Brand block, `Explore` (`Departments`, `About` only), `Departments` (5 links), bottom bar (`JCBOSEUST · Faridabad` + `Made by Pushkar Kataria`) |
| `1391–1405` | Mobile Bottom Dock | 4 tabs (`Back`, `Depts`, `Search`, `About`) — `Search` gated by `!isAbout && (hasQuery || searchOpen)` to prevent double active highlight |
| `1406–1463` | PDF Preview Modal | `AnimatePresence` backdrop + dialog, `iframe` preview, `Open in tab`, desktop `SpecularButton` Download PDF / mobile `<a>` fallback, close button (`modalCloseRef`) |

### 5.2 `DEPARTMENTS` Constant (`App.jsx:14–50`)
| Order | `id` | `title` | `description` | `ids` | `folderColor` |
| :---: | --- | --- | --- | --- | --- |
| 1 | `mechanical` | `Mechanical Engineering` | `ME, Robotics & AI, and Hindi Medium` | `['ME', 'RAI', 'ME-Hindi']` | `#4a7cc7` |
| 2 | `computing` | `Computer Engineering` | `CSE and Information Technology` | `['CSE', 'IT']` | `#3d8bff` |
| 3 | `electronics` | `Electronics Engineering` | `ECE, ENC, IoT, and Electronics` | `['ECE', 'ENC', 'IoT', 'ELX']` | `#2d9c8e` |
| 4 | `electrical` | `Electrical Engineering` | `EE and Instrumentation Control` | `['EE', 'EIC']` | `#5b6f8f` |
| 5 | `civil` | `Civil & Environmental` | `Civil and Environmental Engineering` | `['CVL', 'ENV']` | `#4f8c66` |

### 5.3 `App()` State & Ref Reference (`App.jsx:310–345`)
| Name | Kind | Initial Value | Purpose |
| --- | --- | --- | --- |
| `theme` | State | `localStorage` or `'dark'` | Active theme (`'dark'` \| `'light'`) |
| `data` | State | `{ branches: [], papers: [], loaded: false, error: null }` | Loaded `/data/papers.json` payload |
| `route` | State | `parseRoute(pathname, hash)` | Current SPA route object |
| `query` | State | `''` | Live text in `#searchInput` |
| `searchOpen` | State | `false` | Tracks explicit Search pill/dock intent before typing |
| `searchAllBranches` | State | `false` | Scope toggle (`In <branch>` vs `All departments`) |
| `searchLimit` | State | `90` | Chunk pagination limit for search results |
| `branchFilters` | State | `[]` | Multi-select branch filter array |
| `showElectives` | State | `false` | Expands electives when semester has `>8` subjects |
| `modalPaper` | State | `null` | Paper record currently open in PDF preview modal |
| `hoveredSem` | State | `null` | Semester folder currently open after `170ms` dwell |
| `isCompact` | State | Media query `(max-width: 960px)` / coarse | Switches to mobile/tablet layout & disables heavy FX |
| `finePointer` | State | Media query `(hover: hover) and (pointer: fine)` | Confirms mouse/trackpad availability |
| `reducedMotion` | State | Media query `(prefers-reduced-motion: reduce)` | Disables non-essential motion & WebGL |
| `searchInputRef` | Ref | `null` | Focus target for `/` shortcut & Search nav click |
| `modalCloseRef` | Ref | `null` | Initial focus target when modal opens |
| `folderHoverTimerRef` | Ref | `null` | `170ms` dwell timer ID |
| `folderAnchorRef` | Ref | `{ x: 0, y: 0, sem: null }` | Anchor coordinate for `<6px` stationary check |
| `pendingSearchFocusRef` | Ref | `false` | Defers focus until `AnimatePresence` mounts search input |

---

## 6. Active Stylesheet Checkpoints — `ui/src/index.css` (`1,904` lines)

### 6.1 Section Map
| Lines | Section | Key Selectors & Notes |
| --- | --- | --- |
| `1–55` | `@font-face` declarations | Self-hosted variable `Geist` (`100 900`) & `JetBrains Mono` (`100 800`), Latin + Latin-ext subsets via relative `./assets/fonts/*.woff2`, plus metric-matched `Geist Fallback` & `JetBrains Mono Fallback` |
| `56–90` | `:root` (Dark theme) | `Obsidian Slate` palette, font stacks, Minor-Third `rem` type scale (`0.75rem` floor), `--ease` |
| `91–111` | `[data-theme="light"]` | `Pure Neutral Zinc` palette (`#ededef` canvas, `#ffffff` cards, `#0055a4` YMCA blue) |
| `113–150` | Base resets | `box-sizing: border-box`, `scrollbar-gutter: stable`, `body.modal-open`, `.sr-only` |
| `152–175` | Background layers | `.static-grid-fallback` (`repeating-linear-gradient(-12deg, ...)` masked radially, `0%` GPU), `.rb-bg-layer` (`fixed; inset: 0; z-index: 0; pointer-events: none`) |
| `177–192` | Shell & container | `.app-shell`, `.container` (`max-width: 1120px`, `env(safe-area-inset-*)` horizontal padding) |
| `194–362` | Sticky Navbar | `.navbar` (`backdrop-filter: blur(14px)`), `.nav-center .pill-nav` variable overrides (`!important` over `PillNav.jsx` inline `#26232e`), `72px` `.nav-inner`, `38px` `.brand-seal`, `.theme-switch-wrap` (`44px` tall, decorative `.theme-glyph` icons), `.icon-btn` |
| `363–583` | Main Layout & Masthead | `.main-wrap`, `.page-header::before` ground scrim protecting text legibility, breadcrumbs, `.masthead-row`, `.masthead-title` (`720`), `.masthead-stats-card`, `.masthead-stats` (`align-items: flex-end`), `.masthead-stat.is-primary` (`700` `Counter` + `> span:not(.counter-stat)` accent label) |
| `584–697` | Search Bar & Scope Switch | `min-height: 48px` `#searchInput`, `/` keycap badge, nested-radius `.scope-switch` (`10px` outer / `7px` inner) |
| `698–828` | Balanced 5-Dept Grid | `grid-template-columns: repeat(6, 1fr)`: cards 1–3 `span 2`, card 4 `2 / span 2`, card 5 `4 / span 2` (identical `309px` width on `1280px` desktop); `6px` `.chip` tags; `.bento-title` (`650`) |
| `829–915` | Semester Folder Grid | `.sem-grid` (`3-col` desktop), `.sem-item`, `.sem-folder-wrap` (`flex-shrink: 0` fix preventing clipped `Folder` sheet titles), `.sem-title`, `.sem-sub`, `.sem-foot` |
| `916–1141` | Subject Card Grid | `.subject-group`, `.subject-grid` (`3-col` desktop), `.subject-tile`, `.subject-code`, `.subject-code.is-shared`, `.border-glow-card` & fallback styling, `.electives-toggle` |
| `1142–1213` | Toolbar & Filter Pills | `.branch-pills`, `.subj-pills` (locked `font-weight: 500` in idle & active states to eliminate width jitter), `.branch-pill.active .check-box` (`color: var(--bg)` for `8.83:1` dark / `7.41:1` light) |
| `1214–1382` | PDF Paper Tiles | `.papers-grid`, `.paper-inner`, `.btn-secondary`, `.btn-download-desktop`, `.btn-download-mobile`, `.empty-box` |
| `1383–1475` | About Page | `.about-wrap`, `.about-shell`, `.about-eyebrow`, `.about-title` (`720`), `.about-para` (`1rem` / `1.65` / `62ch` / `text-wrap: pretty`), `.about-facts`, `.about-signoff`, `.about-credit` |
| `1476–1573` | Editorial Footer | `.footer` (`[data-theme="light"] .footer { background: #e4e4e7; }`), `.footer-grid` (3 columns), `.footer-bottom`, `.footer-meta`, `.footer-credit` |
| `1574–1635` | PDF Modal | `.modal-backdrop`, `.modal-dialog`, `.modal-header`, `.modal-actions`, `.modal-body iframe` |
| `1636–1640` | Mobile Dock (base) | Hidden on desktop (`display: none`) |
| `1641–1904` | Responsive Breakpoints | Detailed in §6.3 below |

### 6.2 Every CSS Custom Property (`:root` vs `[data-theme="light"]`)
| Token | Dark (`:root`, Obsidian Slate) | Light (`[data-theme="light"]`, Pure Neutral Zinc) | Role |
| --- | --- | --- | --- |
| `color-scheme` | `dark` | `light` | Native scrollbar/control theming |
| `--nav-bg` | `#0c0e12` | `#ededef` | Header tint base |
| `--bg` | `#0c0e12` | `#ededef` | Primary page canvas |
| `--surface` | `#14171f` | `#ffffff` | Card / tile / modal surface |
| `--surface-hover` | `#1f2532` | `#e4e4e7` | Hover background for interactive cards |
| `--surface-elevated` | `#1b1f29` | `#ffffff` | Raised panels & popovers |
| `--pill-track` | `#14171f` | `#e1e1e5` | `PillNav` joined track fill |
| `--border` | `rgba(235, 240, 250, 0.10)` | `rgba(9, 9, 11, 0.085)` | Hairline structural border |
| `--border-strong` | `rgba(235, 240, 250, 0.21)` | `rgba(9, 9, 11, 0.17)` | Hover / focus / active border |
| `--ink` | `#eef0f5` | `#09090b` | Primary text & headings |
| `--ink-2` | `#b2b9c7` | `#3f3f46` | Secondary descriptions & body copy |
| `--ink-3` | `#8f98ab` | `#52525b` | Muted metadata, codes, timestamps |
| `--accent` | `#6cb4fe` | `#0055a4` | YMCA blue accent (active states, crests) |
| `--accent-soft` | `rgba(108, 180, 254, 0.13)` | `rgba(0, 85, 164, 0.08)` | Subtle accent pill fill |
| `--accent-border` | `rgba(108, 180, 254, 0.36)` | `rgba(0, 85, 164, 0.28)` | Accent hairline border |
| `--top-sheen` | `rgba(255, 255, 255, 0.06)` | `rgba(255, 255, 255, 1)` | Subtle 1px top inset highlight |
| `--card-shadow` | `none` | `0 1px 2px rgba(0,0,0,0.04), 0 6px 16px -8px rgba(0,0,0,0.06)` | Crisp card lift in light mode only |
| `--scrim` | `rgba(6, 7, 10, 0.80)` | `rgba(9, 9, 11, 0.45)` | PDF modal backdrop dim |
| `--font-sans` | `"Geist", "Geist Fallback", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | *(inherited)* | UI & display font stack |
| `--font-mono` | `"JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, SFMono-Regular, Menlo, monospace` | *(inherited)* | Course codes, counters, dates, metadata |
| `--text-xs` | `0.75rem` (`12px` floor) | *(inherited)* | Micro badges, chips, captions |
| `--text-sm` | `0.8125rem` (`13px`) | *(inherited)* | Metadata, buttons, pills |
| `--text-base` | `0.875rem` (`14px`) | *(inherited)* | Default UI body |
| `--text-prose` | `1rem` (`16px`) | *(inherited)* | Long-form About copy |
| `--text-md` | `1rem` (`16px`) | *(inherited)* | Card titles & prominent labels |
| `--text-lg` | `1.25rem` (`20px`) | *(inherited)* | Subheadings |
| `--text-display-sm` | `clamp(1.5rem, 1.15rem + 1.5vw, 2.25rem)` | *(inherited)* | `/#/about` heading (`rem + vw` for WCAG 1.4.4) |
| `--text-display` | `clamp(1.75rem, 1.25rem + 2.4vw, 2.875rem)` | *(inherited)* | Masthead H1 (`rem + vw` for WCAG 1.4.4) |
| `--ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | *(inherited)* | Shared expo-out deceleration curve |

### 6.3 Responsive Breakpoints (`index.css:1642–1904`)
| Breakpoint | Layout Changes |
| --- | --- |
| `> 960px` (Desktop) | `6`-col balanced `3+2` dept grid (`309×194` each @ `1280px`), `3`-col folders / subjects / PDF tiles, `Waves` WebGL2 canvas active, `72px` frosted navbar |
| `<= 960px` (Tablet) | `4`-col balanced `2+2+1` centered dept grid (`378px` each @ `820px`), `2`-col folders & subjects, `useDesktopFx = false` (static CSS contour lines, `0%` GPU) |
| `<= 768px` | Solid navbar background (drops `backdrop-filter` blur for smooth scroll on budget phones), `44px+` touch targets |
| `<= 720px` | `1`-col dept grid, horizontally scrollable pill strip where needed |
| `<= 640px` (Phone) | `2`-col compact semester folders (`size={0.56}`), `1`-col subjects & PDF tiles, `50px` fixed bottom `.mobile-dock` (4 tabs: `Back`, `Depts`, `Search`, `About`), flush-right `Counter` (`fontSize={24}`) |
| `<= 480px` | Tightened padding & compact header spacing (`119px` breathing room verified between brand crest & `SquishSwitch` on `390×844`) |

---

## 7. React Bits Component Inventory (Active vs Rejected)

All components were fetched unmodified from the live React Bits registry (`https://reactbits.dev/registry.json`, which exposes **`643` unique entries** — note that newer components such as `SquishSwitch`, `RubberSegment`, and `BellToggle` are present in live `registry.json` even though they are absent from older offline `catalog.md` snapshots).

### 7.1 Active Components (`9` unmodified/tuned; unused `24` pruned from disk)
| # | Component | Path | Mounted Where | Key Config / Notes | WebGL | Extra Deps |
| :---: | --- | --- | --- | --- | :---: | --- |
| 1 | **`LetterGlitch`** | `components/LetterGlitch.jsx` | Fixed `.rb-bg-layer` (`!reducedMotion` — desktop, tablet & phone) | `interactive={true}` on ALL devices, passive `touchstart`/`touchmove`/`touchend`/`touchcancel` listeners + `380–420 ms` `holdUntil` tap glow, `cursorRadius={isCompact ? 105 : 120}`, `clickEffect="none"`, subtle palette-matched opacity (`0.105`/`0.095` desktop), `dpr` `1` phone / `<=1.25` desktop *(omit `backgroundColor`!)* | `1` | None |
| 2 | **`TextType`** | `components/TextType.jsx` | Home hero `<h1>` | Cycles 2 zero-descender lines (`'B.Tech Question Papers'` ↔ `'YMCA Exam Archive'`), `deleteMode="backspace"`, `typeEffect="none"`, `initialDelay={0}`, `typingSpeed={40}`, `deletingSpeed={24}`, `cursorStyle="bar"`, `cursorColor={accent}` | `0` | `gsap` |
| 3 | **`FlipCard`** | `components/FlipCard.jsx` | `.nav-right` (`44×44` circular Moon/Sun coin) | `width={44}`, `height={44}`, `radius={22}`, `flipped={isLight}`, `draggable={false}`, `tilt={true}`, `tiltMax={7}`, `glareOpacity={0.08}`, `hoverScale={1.02}` | `0` | `motion` |
| 4 | **`PillNav`** | `components/PillNav.jsx` | `.nav-center` header | `Departments`, `Search`, `About`; `layout="joined"`, `size="md"`, `surface="solid"`, `bounce={0}`, `stretch={0}` | `0` | None |
| 5 | **`Folder`** | `components/Folder.jsx` | Branch Overview semester grid | `items={docItems}` (deduped abbreviations via `seenAbbr`), `size={isTiny ? 0.44 : isCompact ? 0.56 : 0.78}`, tuned lift (`g.tabH + g.h * 0.28`) so hovered papers stay cleanly inside card bounds, stationary dwell (`240ms`/`6px`) | `0` | None |
| 6 | **`SpotlightCard`** | `components/SpotlightCard.jsx` | Home stat box (desktop), subject tiles, PDF tiles | Single border (`.spotlight-card__border` hidden on `.rb-spot-card`), subtle spotlight + hover lift | `0` | None |
| 7 | **`BorderGlow`** | `components/BorderGlow.jsx` | Home dept cards & branch cards (desktop) | Restrained `glowIntensity` (`0.09` light / `0.16` dark) | `0` | None |
| 8 | **`SpecularButton`** | `components/SpecularButton.jsx` | **PDF modal Download PDF button ONLY** (desktop) | `size="sm"`, `radius={8}`, `tint={accent}`, `followMouse={false}` | `1` *(modal only)* | None |
| 9 | **`Counter`** | `components/Counter/Counter.jsx` | Hero `1,586` papers stat ONLY (`5` & `13` static) | `Nugget` font (`fontWeight={400}`, `fontSize={isCompact ? 34 : isTabletOrMobile ? 37 : 42}`), `motionBlur={false}`, `intro={false}` | `0` | None |

**Note on `PillNav` CSS override:** `ui/src/index.css` overrides `.nav-center .pill-nav` to match the lighter solid `--nav-bg` header (`#151922` dark / `#f6f6f8` light, `backdrop-filter: none`, zero bleed-through on scroll).

### 7.2 Rejected / Unused Components (`26` total — `24` unused on disk + `2` removed; do NOT re-introduce)
| Component | Reason Rejected / Replaced |
| --- | --- |
| `TargetCursor` | Distracting custom crosshair reticle over an academic archive |
| Custom CSS halo cursor | Violated "React Bits only, no custom cursors" rule; hurt readability |
| `ClickSpark` | Burst sparks felt noisy/cheap on click interactions |
| `Magnet` (on logo) | User disliked the logo shifting position when hovering near it |
| `GlowCursor` | Washed out text behind the glowing halo |
| `Ribbons` | Excess cursor trail clutter across reading views |
| `SwarmCursor` | Too chaotic for study/exam preparation |
| `SplashCursor` | Heavy fluid shader; unreadable collisions over text |
| `BlobCursor` | Required `three` dependency; poor SwiftShader/low-end performance (`three` uninstalled) |
| `GhostCursor` | Laggy trailing ghost aesthetic rejected by user |
| `Crosshair` | Incompatible with clean editorial archive tone |
| `Noise` | Grain overlay dirtied light mode surfaces |
| `ShinyText` | Looked gimmicky/AI-template on headings |
| `DecryptedText` | Scrambling characters slowed reading comprehension |
| `StarBorder` | Neon animated stroke felt cheap/sloppy |
| `BlurText` | Sluggish blur-in hurt perceived snappiness |
| `GlareHover` | Squircle sticker glare looked noisy on academic cards |
| `SplitFlapText` | Mechanical flipboard felt busy compared to `Counter` |
| `CountUp` | `replayOnHover` re-triggered annoyingly on mouseover; `mode="roll"` clipped digits; replaced by `Counter` |
| `CursorGrid` | Grid squares looked too large and distracting behind content |
| `DotField` | User disliked dot-field aesthetic; replaced by `Waves` → `LetterGlitch` |
| `Waves` | User preferred interactive `LetterGlitch` matrix aesthetic over contour waves |
| `SquishSwitch` | User disliked nested switch capsule; replaced by `RubberSegment` → `FlipCard` |
| `RubberSegment` | User disliked dual-slot toggle capsule; replaced by `FlipCard` 3D Moon/Sun coin |
| `FadeContent` | Nested GSAP delayed fade caused choppy double-transition with `AnimatePresence` |
| `AnimatedContent` | Nested GSAP entrance caused choppy double-transition; replaced by single-engine `motion/react` |

---

## 8. Color System & WCAG 2.2 AA/AAA Audit

### 8.1 Installed Color Tooling (`accessible-color-system` Skill)
Eight GitHub color repositories were evaluated (none shipped a native `SKILL.md`):
- **Installed (winning 3 npm packages)** inside `/Users/pushkarkataria07/.gemini/config/skills/accessible-color-system/`:
  - `colorjs.io` `^0.7.1` — OKLCH conversions, WCAG 2.1 contrast math, APCA, `deltaE(..., '2000')`
  - `@radix-ui/colors` `^3.0.0` — 12-step perceptual neutral/accent scale architecture
  - `@adobe/leonardo-contrast-colors` `^1.1.0` — contrast-targeted adaptive blue generation
- **Evaluated (not installed):** `Danishmk1286/WCAG-Contrast-Checker-Ai`, `Tanaguru/Contrast-Finder`, `ArghoPH/ronghor`, `javisperez/tailwindcolorshades`, `ibodev1/tailwindcss-palette-generator` (see `accessible-color-system/references/repo-comparison.md`).

Files in `/Users/pushkarkataria07/.gemini/config/skills/accessible-color-system/`:
- `SKILL.md` (`3,562 B`)
- `package.json` (`372 B`) / `package-lock.json` (`3,863 B`)
- `references/leonardo-llms.txt` (`3,692 B`)
- `references/repo-comparison.md` (`1,599 B`)
- `scripts/audit-palette.mjs` (`3,651 B`)

### 8.2 Verified Live OKLCH & WCAG 2.1 Contrast Matrices (Zero Failing Pairs)

#### Dark Mode — Obsidian Slate (`:root`)
`--bg` vs `--surface` **ΔE 2000 = `3.99`** | Total failing pairs (< 4.5:1): **`0`**

| Foreground | Hex | OKLCH (`L, C, H`) | vs `bg` `#0c0e12` | vs `surface` `#14171f` | vs `elevated` `#1b1f29` | vs `hover` `#1f2532` | vs `pillTrack` `#14171f` |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `--ink` | `#eef0f5` | `0.9550, 0.0070, 268.5` | `16.94:1` | `15.71:1` | `14.45:1` | `13.45:1` | `15.71:1` |
| `--ink-2` | `#b2b9c7` | `0.7846, 0.0213, 264.4` | `9.80:1` | `9.09:1` | `8.36:1` | `7.79:1` | `9.09:1` |
| `--ink-3` | `#8f98ab` | `0.6787, 0.0299, 265.4` | `6.67:1` | `6.18:1` | `5.69:1` | `5.29:1` | `6.18:1` |
| `--accent` | `#6cb4fe` | `0.7533, 0.1297, 250.5` | `8.83:1` | `8.19:1` | `7.53:1` | `7.01:1` | `8.19:1` |
| Active `.check-box` | `#0c0e12` on `#6cb4fe` | — | — | — | — | — | **`8.83:1`** *(fixed from failing white-on-blue `2.19:1`)* |

#### Light Mode — Pure Neutral Zinc (`[data-theme="light"]`)
`--bg` vs `--surface` **ΔE 2000 = `3.79`** | Total failing pairs (< 4.5:1): **`0`**

| Foreground | Hex | OKLCH (`L, C, H`) | vs `bg` `#ededef` | vs `surface` `#ffffff` | vs `elevated` `#ffffff` | vs `hover` `#e4e4e7` | vs `pillTrack` `#e1e1e5` |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `--ink` | `#09090b` | `0.1408, 0.0044, 285.8` | `17.02:1` | `19.90:1` | `19.90:1` | `15.68:1` | `15.26:1` |
| `--ink-2` | `#3f3f46` | `0.3703, 0.0119, 285.8` | `8.93:1` | `10.44:1` | `10.44:1` | `8.23:1` | `8.01:1` |
| `--ink-3` | `#52525b` | `0.4419, 0.0146, 285.8` | `6.61:1` | `7.73:1` | `7.73:1` | `6.09:1` | `5.93:1` |
| `--accent` | `#0055a4` | `0.4537, 0.1453, 254.2` | `6.33:1` | `7.41:1` | `7.41:1` | `5.84:1` | `5.68:1` |
| Active `.check-box` | `#ffffff` on `#0055a4` | — | — | — | — | — | **`7.41:1`** |

Surface OKLCH coordinates:
- Dark: `--bg` `#0c0e12` (`0.1634, 0.0091, 264.3`), `--surface` `#14171f` (`0.2052, 0.0167, 268.8`), `--elevated` `#1b1f29` (`0.2398, 0.0201, 267.8`), `--hover` `#1f2532` (`0.2646, 0.0260, 265.4`).
- Light: `--bg` `#ededef` (`0.9467, 0.0027, 286.3`), `--surface` `#ffffff` (`1.0000, 0.0000, none`), `--hover` `#e4e4e7` (`0.9197, 0.0040, 286.3`), `--pill-track` `#e1e1e5` (`0.9109, 0.0054, 286.3`).

### 8.3 Rejected Light Palettes (Do NOT Reuse)
| Canvas / Surface | OKLCH (`L, C, H`) | ΔE 2000 | Why Rejected |
| --- | --- | ---: | --- |
| `#f7f8fa` / `#ffffff` | `0.9789, 0.0029, 264.5` | `1.78` | Too bright/washed out; cards vanished into canvas; old `ink-3` failed on hover |
| `#e2e6ed` / `#f8f9fb` | `0.9239, 0.0104, 261.8` | `4.81` | Cold overcast blue-grey cast (`H=261.8°`) |
| `#eeebe3` / `#fcfbf9` | `0.9402, 0.0112, 89.7` | `4.35` | User explicitly rejected warm/cream yellow tint (`H=89.7°`) |

---

## 9. Typography, Variable Fonts & Accessibility Scale

### 9.1 Font Loading Pipeline (Zero CDN, Zero CLS)
All 4 variable WOFF2 files live in `ui/src/assets/fonts/` and are emitted by Vite into `ui/dist/rb-assets/` (`Content-Type: font/woff2`, `200 OK`, `0` external font requests):
- **`Geist`** (`100 900`, `font-display: swap`) — geometric-humanist sans with crisp `1 / l / I` disambiguation.
  - Fallback: `Geist Fallback` (`Arial`, `Helvetica Neue`, `size-adjust: 104%`, `ascent-override: 93%`, `descent-override: 22%`, `line-gap-override: 0%`).
- **`JetBrains Mono`** (`100 800`, `font-display: swap`) — disambiguated `0 / O` and `1 / l / I` for course codes (`PCC-RAI-504/21`), counters, years, and file sizes.
  - Fallback: `JetBrains Mono Fallback` (`Menlo`, `Courier New`, `size-adjust: 100%`, `ascent-override: 96%`, `descent-override: 24%`, `line-gap-override: 0%`).
- **`Nugget`** (`400`, `font-display: swap`, `nugget-almairatype.ttf`, `19.7 KB`, Almairatype Studio / BeFonts — *personal use only*) — display font for hero `TextType`, inner `<FitHeading>` titles (auto-sized to `~95%` viewport width on mobile `≤ 720px`), About title, and hero/About numerals (`Sem 1-8` uses a native hyphen).

### 9.2 Typographic Features & Selective Bold Hierarchy
- **Numeric alignment:** `font-variant-numeric: tabular-nums lining-nums` on counters, paper counts, and table/metadata numbers.
- **No accidental ligatures:** `font-variant-ligatures: none` on monospace course codes so `->` / `!=` / `1l` never distort codes.
- **No hover width jitter:** `.branch-pill` and `.subj-pill` lock `font-weight: 500` in both resting and active states.
- **Selective bolding (per user refinement):**
  - `720`: `.masthead-title`, `.about-title`
  - `700`: Hero `Counter` (`1,586`), `.masthead-stat.is-primary`
  - `650`: `.bento-title`, `.section-title`
  - `400`–`500`: Body copy, metadata, pills, chips, nav items
- **WCAG 1.4.4 & 1.4.12 compliance:**
  - `0.75rem` (`12px`) strict minimum floor across all text tokens.
  - `rem + vw` inside `clamp()` for display sizes (`--text-display`, `--text-display-sm`) so browser text zoom scales predictably.
  - `min-height` (never rigid `height`) on text-bearing controls so WCAG 1.4.12 text-spacing overrides (`line-height: 1.5`, `letter-spacing: 0.12em`, `word-spacing: 0.16em`) produce zero clipping (`overflow: false`).
  - Editorial reading measure on `/#/about`: `1rem` (`16px`), `line-height: 1.65`, `max-width: 62ch`, `text-wrap: pretty`.

---

## 10. Motion, Interaction & Mobile Performance Choreography

### 10.1 Full-Stage Page & Modal Transitions
- **`AnimatePresence mode="wait" initial={false}`** wraps the entire `<motion.div key={pageKey}>` stage containing **both** `pageHeaderNode` and `pageBodyNode`.
  - Desktop entrance/exit: `initial={{ opacity: 0, y: 10 }}`, `animate={{ opacity: 1, y: 0 }}`, `exit={{ opacity: 0, y: -6 }}`, `duration: 0.22s`, ease `[0.22, 1, 0.36, 1]`.
  - Compact/mobile entrance/exit: `y: 6 / -4`, `duration: 0.16s`.
  - Verified mid-transition opacity fade (`0.031374`) during route switch.
- **Critical Focus Preservation Rule (`pageKey` vs `bodyKey`):**
  ```js
  const pageKey = `${route.page}|${route.deptId || ''}|${route.branchId || ''}|${route.sem ?? ''}|${route.inOther ? 1 : 0}|${route.viewAll ? 1 : 0}|${route.subject || ''}`;
  const bodyKey = `${pageKey}|${hasQuery ? 'q' : ''}`;
  ```
  `pageKey` deliberately **excludes** `hasQuery` so typing the first character in `#searchInput` transitions ONLY `bodyContent` (`AnimatedContent`) without unmounting `#searchInput` or dropping keyboard focus!
- **PDF Modal:** `AnimatePresence` fades backdrop (`0.18s`) and lifts/scales `.modal-dialog` (`y: 12 → 0`, `scale: 0.98 → 1`, `0.22s`, ease `[0.22, 1, 0.36, 1]`).

### 10.2 `SquishSwitch` Light/Dark Toggle
- Mounted in `.nav-right` inside `.theme-switch-wrap` (`height: 44px`, matching `PillNav size="md"`).
- Uses decorative `MoonIcon` and `SunIcon` glyphs flanking the unmodified React Bits `SquishSwitch` (`52×28`, `stretch={28}`, `colorDuration={260}`).
- Verified live: `darkState.checked: "false"` → `lightState.checked: "true"`, smooth elastic thumb squish, zero overlap on `390×844` (`119px` gap between brand seal and switch).

### 10.3 `Counter` Hero Statistic
- Animates **only** `1,586` (`5` departments and `13` branches remain crisp static `<strong>` numerals).
- `intro={true}` plays once on mount (`duration={0.95}`, `bounce={0.14}`, `stagger={0.07}`, `fade={0.32}`, `motionBlur={false}`).
- **Zero hover replay** (`hoverChanged: false` verified via CDP).

### 10.4 Semester `Folder` Dwell Logic (`App.jsx:811–827`)
- Problem solved: Moving the cursor across semester folders toward the navbar previously caused folders to flutter open unintentionally.
- Fix: `openOn="click"` disables immediate hover opening inside `Folder.jsx`, and `.sem-item` runs a custom **stationary pointer dwell check**:
  - `folderHoverTimerRef` waits **`170ms`** before setting `hoveredSem = s`.
  - If the pointer moves **`>= 6px`** from `folderAnchorRef` before `170ms` elapses, the timer resets/cancels.
  - Verified live: rapid sweeping across folders (`55ms` steps) keeps every folder closed; pausing for `280ms` opens the target folder smoothly.
  - Lowered from an earlier `420ms` / `<8px` dwell so intentional hovers still feel snappy.

### 10.5 `LetterGlitch` Background & Reduced-Motion Fallback
- Enabled everywhere motion is allowed (`useInteractiveBg = !reducedMotion` — desktop, tablet, **and** phones) with `interactive={true}` on ALL devices, passive `touchstart`/`touchmove`/`touchend`/`touchcancel` listeners + `380–420 ms` `holdUntil` fade pulse on touch devices (never blocks scrolling), and scroll-linked drift (`-Math.min(140, scrollY * 0.14)px` inside `calc(100lvh + 140px)`) on desktop. Compact/touch screens use `fontSize={11}`, `spacing={0.55}`, `cursorRadius={105}`, `dpr={1}`; desktop uses `fontSize={13}`, `spacing={0.72}`, `cursorRadius={120}`, `dpr <= 1.25`. **Important:** omit `backgroundColor` because `LetterGlitch.jsx` treats any truthy string — even `"transparent"` — as opaque RGB `[r,g,b,1]`.
- Under `prefers-reduced-motion: reduce`: Mounts `.static-grid-fallback` (pure CSS `-12deg` hairline stripes with radial mask — **`0` WebGL contexts, `0%` GPU draw**).

---

## 11. Navigation, Search, Tiering & Subject Abbreviations

### 11.1 Search Architecture & Focus Hygiene
- **Single desktop Search trigger:** Inside `PillNav` (`Departments`, `Search`, `About`). Duplicate `.nav-search-btn` and footer `Search archive` links were removed during unslop pass.
- **Clicking `Search` from `/#/about`:** Navigates to `#/` with `pendingSearchFocusRef.current = true`; `#searchInput` focuses cleanly after `AnimatePresence` mounts it and retains focus through typing (verified typing `"cad"`).
- **`onBlur` safety:** Clears `searchOpen` ONLY when `query` is empty AND `e.relatedTarget` is outside `.search-row`.
- **`popstate` safety:** Browser Back/Forward clears `query`, `searchOpen`, `searchAllBranches`, `branchFilters`, and `showElectives`.
- **Keyboard shortcuts:** `/` focuses `#searchInput` when not typing in an input; `Escape` closes the PDF modal first, otherwise clears active search query/state.
- **Mobile dock active state:** `Search` tab highlights with `!isAbout && (hasQuery || searchOpen)` so `Search` and `About` can never highlight simultaneously.

### 11.2 Scored Multi-Field Search
- Matches query tokens across `subject`, `title`, `courseCode`, `branchId`, `year`, and `filename`.
- Supports scope switch (`In <branch>` vs `All departments`) when browsing inside a branch.
- Multi-select branch filter pills allow ticking 2+ branches simultaneously (e.g., `CSE` + `RAI`).
- Renders in chunks of `90` with a `Show more` button to prevent DOM lag on broad queries.

### 11.3 Core / Elective Tiering & Shared Sem 1–2 Subjects
- When a semester contains `>8` subjects, `App.jsx` displays `core` subjects prominently and tucks `elective` subjects behind a clean `.electives-toggle` disclosure so first-time visitors are not overwhelmed.
- In Semesters `1` and `2`, each branch view appends a `Shared Sem 1 Subjects` / `Shared Sem 2 Subjects` section pulled from the hidden `Common` bucket (`109` papers total) — keeping the Home page free of a confusing "Common Year" card while ensuring no fresher paper is unreachable.

### 11.4 Cross-Branch Matching (`canonicalKey`)
- Opening any subject renders a segmented switcher: **`<Branch> · <Subject>` | `Other Branch · Same Subject`**.
- `getOtherPapers(bId, sem)` groups all papers sharing the exact same `canonicalKey` across all other branches (regardless of semester number or syllabus code variation) — eliminating the clutter of giant standalone "Other Branch Papers" folders.

### 11.5 Complete `SUBJECT_ABBREV` Dictionary (`App.jsx:231–284`, `51` entries)
Used by `subjectAbbrev(name)` to print crisp short names on the paper sheets inside each `Folder`:

| Normalized Subject Name (lowercase) | Folder Sheet Label |
| --- | --- |
| `machine learning` | `ML` |
| `communication systems` | `CS` |
| `digital signal processing` | `DSP` |
| `probability & statistics` / `probability and statistics` | `P&S` |
| `cyber laws & security` / `cyber laws and security` | `CLS` |
| `cad / cam` / `cad/cam` | `CAD` |
| `web technology & information retrieval` | `WTIR` |
| `web technology` | `WT` |
| `data structures` | `DS` |
| `data structures & algorithms` | `DSA` |
| `operating systems` | `OS` |
| `database management systems` | `DBMS` |
| `computer networks` | `CN` |
| `computer architecture & organization` | `CAO` |
| `computer organization & architecture` | `COA` |
| `artificial intelligence` | `AI` |
| `internet of things` | `IoT` |
| `object oriented programming` | `OOP` |
| `software engineering` | `SE` |
| `design & analysis of algorithms` | `DAA` |
| `discrete structures` | `DS` |
| `discrete mathematics` | `DM` |
| `microprocessors & microcontrollers` | `MPMC` |
| `microprocessor` | `MP` |
| `analog electronics` | `AE` |
| `digital electronics` | `DE` |
| `signals & systems` | `S&S` |
| `control systems` | `CTRL` |
| `power systems` | `PS` |
| `power electronics` | `PE` |
| `electric machines` / `electrical machines` | `EM` |
| `strength of materials` | `SOM` |
| `fluid mechanics` | `FM` |
| `heat transfer` | `HT` |
| `thermodynamics` | `TD` |
| `theory of machines` | `TOM` |
| `manufacturing technology` | `MT` |
| `engineering mathematics` | `Math` |
| `engineering physics` | `Phy` |
| `engineering chemistry` | `Chem` |
| `environmental studies` | `EVS` |
| `essence of indian traditional knowledge` | `EITK` |
| `compiler design` | `CD` |
| `theory of computation` | `TOC` |
| `machine design` | `MD` |
| `robotics` | `ROB` |
| `embedded systems` | `ES` |

---

## 12. Backend Server Specification — `server.py` (`602` lines)

Pure Python standard library (`BaseHTTPRequestHandler`, `threading`, `hashlib`, `hmac`, `secrets`, `urllib.parse`, `argparse`). Zero third-party Python dependencies required.

### 12.1 Code Checkpoints
| Lines | Symbol / Block | Responsibility |
| --- | --- | --- |
| `26–41` | Constants & Locks | `ROOT`, `DATA_DIR`, `PAPERS_DIR`, `INDEX_PATH`, `ADMIN_CONFIG_PATH`, `MAX_UPLOAD_BYTES` (`25 MB`), `TOKEN_TTL_SECONDS` (`24 h`), `PBKDF2_ITERATIONS` (`600,000`), `MIN_PASSCODE_LENGTH` (`12`), `INDEX_LOCK`, `CONFIG_LOCK`, `LOGIN_LOCK`, `LOGIN_MAX_FAILURES` (`10`), `LOGIN_WINDOW_SECONDS` (`60.0`) |
| `42–54` | `CSP_HEADER` | Content-Security-Policy header attached to responses |
| `55–79` | Login Rate Limiter | `_check_login_rate_limit(ip)`, `_record_login_failure(ip)`, `_clear_login_failures(ip)` |
| `81–90` | Reused Helpers | `slug_folder`, `clean_subject_and_key` imported/fallback from `scrape_all.py` |
| `91–133` | PBKDF2 Auth | `_pbkdf2_hash(password, salt_hex)`, `ensure_admin_config(override_password)` (creates `admin_config.json` with `0600` perms), `verify_password(password)` |
| `134–160` | Bearer Tokens | `issue_token()` (HMAC-SHA256 signed expiring token, `24h` TTL) and `verify_token(token)` |
| `161–176` | Atomic Index IO | `read_index_safe()` and `write_index_atomic(data)` (writes temp file + `os.replace` under `INDEX_LOCK`) |
| `177–224` | `parse_multipart_form` | Zero-dep multipart/form-data parser for PDF uploads |
| `225–272` | `PYQHandler` helpers | `log_message`, `_send_security_headers`, `_send_json`, `_read_body`, `_bearer_token`, `_require_admin` |
| `273–383` | `do_GET` | API health/status, SPA/admin routing, `/rb-assets/*`, blocked files (`404`), `Range` byte streaming (`206` / `416`), cache headers |
| `384–523` | `do_POST` | `/api/admin/login`, `/api/admin/password`, `/api/admin/upload` |
| `524–572` | `do_DELETE` | `/api/admin/papers/<id>` (atomic index removal + safe PDF unlink) |
| `573–602` | `main()` | CLI flags (`--host`, `--port`, `--set-password`) |

### 12.2 Complete HTTP API Contract
| Method | Endpoint | Auth | Request Payload / Params | Responses |
| --- | --- | :---: | --- | --- |
| `GET` | `/api/health` | Public | None | `200 OK` JSON health payload |
| `GET` | `/api/admin/status` | Optional Bearer | `Authorization: Bearer <token>` | `200 OK` JSON auth/config status |
| `POST` | `/api/admin/login` | Public (rate-limited) | `{"password": "..."}` | `200 OK` `{ok, token, expiresAt}` · `400` bad JSON · `401` wrong passcode · `429` >10 fails/60s |
| `POST` | `/api/admin/password` | Admin Bearer | `{"password": "..."}` (min `4` chars) | `200 OK` `{ok, token, expiresAt}` (re-issues token) · `400` invalid · `401` unauth |
| `POST` | `/api/admin/upload` | Admin Bearer | `multipart/form-data`: PDF file (`<= 25 MB`, must start with `%PDF`), `branchId`, `semester` (`0..8`), `subject`, `year` (4 digits) | `201 Created` `{ok, paper, totalPapers}` · `400` validation error · `401` unauth |
| `DELETE` | `/api/admin/papers/<id>` | Admin Bearer | Path matches `[A-Za-z0-9_-]+` | `200 OK` `{ok, deletedId, totalPapers}` · `401` unauth · `404` missing paper/index |

### 12.3 Security Headers, Cache Control & Blocked Paths
- **Security headers on responses (`_send_security_headers`):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy: <CSP_HEADER>`
- **Cache policy:**
  - `Cache-Control: no-store` on JSON APIs and `.html`/`.js`/`.css`/`.json`
  - `Cache-Control: public, max-age=3600` on static binaries (PDFs, fonts, images)
- **PDF streaming:** Supports `Accept-Ranges: bytes` and `Range: bytes=start-end` (`206 Partial Content` + `Content-Range`, or `416` if out of range) so Chrome/Safari PDF iframes seek cleanly across large scanned papers.
- **Strict static allowlist (`server.py`):** Serves only `/`, `/about`, `/admin`, `/theme-init.js`, `/rb-assets/*`, `/assets/*`, `/data/papers.json`, `/papers/*`, and root admin/legacy assets (`styles.css`, `theme.js`, `app.js`, `admin.js`). Case-insensitive matching prevents macOS APFS bypasses for `/ADMIN_CONFIG.JSON`, `/SERVER.PY`, `/.GIT/*`, `/.serena/*`, or `/README.md` (`404`). Path traversal fails `os.path.realpath` containment checks.

---

## 13. Legacy Frontend & Hidden `/admin` Upload Studio

### 13.1 Active Hidden Admin Studio (`/admin`)
Served **only** when visiting `/admin` or `/admin/`. Intentionally excluded from all public student UI links, navbars, footers, and search results.
- **`admin.html`** (`196` lines, `9,441 B`): Login gate, tabbed studio (`Upload PDF`, `Manage Papers`, `Passcode`), drag-and-drop PDF dropzone, preview modal. Loads `styles.css` + `theme.js` + `admin.js`.
- **`admin.js`** (`453` lines, `17,067 B`) key checkpoints:
  - `51–79`: `escapeHtml`, `encodePath`, `formatBytes`, `semShort`, `showFeedback`
  - `80–127`: `syncLockView`, `setTab`, `refreshSubjectSuggestions`, `populateBranches`
  - `128–193`: `renderManageList`, `openPreview`, `closePreview`
  - `194–235`: `setSelectedPdf`, `deletePaper` (`DELETE /api/admin/papers/<id>`)
  - `236–424`: `bindEvents` (`POST /api/admin/login`, `POST /api/admin/upload`, `POST /api/admin/password`)
  - `425–453`: `init` (`GET /data/papers.json`, `GET /api/admin/status`)
- **Initial passcode:** Generated randomly on first run (printed once to server stdout) or provided via `YMCA_PYQ_ADMIN_KEY` / `python3 server.py --set-password "<new>"` (min `12` chars; change anytime in `/admin` Passcode tab).

### 13.2 Legacy Vanilla Student Frontend (Retained Fallback)
When `ui/dist/index.html` exists (current state), `server.py` serves the React SPA for `/` and `/about`. Legacy files remain at repo root (note `styles.css` and `theme.js` are still actively loaded by `admin.html`):
- `index.html` (`148` lines, `7,613 B`)
- `about.html` (`105` lines, `5,751 B`)
- `app.js` (`1,870` lines, `69,952 B`)
- `styles.css` (`2,804` lines, `64,872 B`) — **actively used by `/admin`**
- `theme.js` (`220` lines, `8,644 B`) — **actively used by `/admin`**

---

## 14. Archive Data Reference — `data/papers.json`

- **Generated timestamp:** `2026-12-14T13:24:47.757043+00:00`
- **Top-level keys:** `['generatedAt', 'totalPapers', 'branches', 'papers']`
- **Indexed papers:** **`1,586`** (`1,634,386,428` bytes = `1,558.67 MB`; top-level `totalPapers` field still reads `1,606`, see §1.3)
- **Branches:** `14` archive buckets (`13` visible in UI + hidden `Common` pool)
- **Unique subjects / canonical keys:** `216` / `216` (strictly 1-to-1)
- **Tiers:** `core`: **`1,255`** (`79.1%`) · `elective`: **`331`** (`20.9%`)

### 14.1 Per-Paper Record Schema (`papers[*]`, `15` keys)
| Key | Type | Example / Values |
| --- | --- | --- |
| `id` | `string` | `"rai-5400-1"`, `"env-2611-1"`, `"common-5647-1"` |
| `branchId` | `string` | One of `14` IDs (`Common`, `CSE`, `IT`, `RAI`, `ECE`, `ENC`, `IoT`, `EIC`, `ELX`, `EE`, `ME`, `ME-Hindi`, `CVL`, `ENV`) |
| `semester` | `int` | `1..8`, or `0` (`Misc`) |
| `subject` | `string` | Normalized display subject name (e.g. `"Communication Systems"`) |
| `canonicalKey` | `string` | Cross-branch matching key (1-to-1 with `subject`) |
| `title` | `string` | Original or cleaned DSpace item title |
| `courseCode` | `string` | Printed code if extracted (e.g. `"PCC-RAI-504/21"`) or `""` |
| `year` | `string` | `"2018"`..`"2026"` or `"Unknown"` |
| `date` | `string` | DSpace issue date metadata |
| `filename` | `string` | Filename on disk (e.g. `"87.pdf"`, `"B.tech RAI8.pdf"`) |
| `path` | `string` | Web-served relative path under `/papers/...` |
| `sizeBytes` | `int` | Byte length of PDF file |
| `dspaceUrl` | `string` | Historical source DSpace handle URL (informational only; never fetched at runtime) |
| `uploadedByAdmin` | `bool` | `false` on mirrored papers, `true` on `/admin` uploads (`0` currently) |
| `tier` | `string` | `"core"` or `"elective"` |

### 14.2 Complete `14` Branch Metadata (`data.branches`)
| Branch ID | Department (UI) | UI Display Name | `shortCode` | DSpace Handle | Total |
| --- | --- | --- | --- | --- | ---: |
| `Common` | *(Hidden Pool)* | Common & Fresher Year | `Common` | `123456789/3520` | `134` |
| `CSE` | Computer Engg. | Computer Science & Engg. | `CSE · DS · AIML` | `123456789/186` | `223` |
| `IT` | Computer Engg. | Information Technology | `IT` | `123456789/187` | `72` |
| `RAI` | Mechanical Engg. | Robotics & Artificial Intelligence | `RAI` | `123456789/1379` | `109` |
| `ECE` | Electronics Engg. | Electronics & Communication | `ECE` | `123456789/191` | `142` |
| `ENC` | Electronics Engg. | Electronics & Computer | `ENC` | `123456789/1731` | `98` |
| `IoT` | Electronics Engg. | Electronics Engineering (IoT) | `IoT` | `123456789/1126` | `95` |
| `EIC` | Electrical Engg. | Electronics & Instrumentation | `EIC` | `123456789/1177` | `82` |
| `ELX` | Electronics Engg. | Electronics Engineering | `ELX` | `123456789/1318` | `25` |
| `EE` | Electrical Engg. | Electrical Engineering | `EE` | `123456789/188` | `177` |
| `ME` | Mechanical Engg. | Mechanical Engineering | `ME` | `123456789/193` | `164` |
| `ME-Hindi` | Mechanical Engg. | Mechanical Engg. (Hindi) | `ME Hindi` | `123456789/194` | `77` |
| `CVL` | Civil & Env. | Civil Engineering | `Civil` | `123456789/190` | `165` |
| `ENV` | Civil & Env. | Environmental Engineering | `ENV` | `123456789/2229` | `73` |
| **Total** | **5 Depts** | **13 Visible + 1 Hidden** | — | — | **`1,636`** |

**Why users sometimes say "14 or 15 branches":** `13` distinct B.Tech branches appear in the UI (`CSE` bundles `CE/CSE`, `Data Science`, and `AIML` under the same DSpace handle `123456789/186`), plus the hidden `Common` pool = `14` archive buckets (counting `DS`/`AIML` separately explains the perceived `15`).

### 14.3 Exact `14 × 9` Branch × Semester Matrix (`S1..S8`, `S0 = Misc`)
| Branch ID | Total | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | Misc (S0) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Common` | `134` | `38` | `22` | `22` | `7` | `18` | `11` | `16` | `0` | `0` |
| `CSE` | `223` | `4` | `6` | `28` | `34` | `47` | `40` | `55` | `0` | `9` |
| `IT` | `72` | `0` | `2` | `12` | `6` | `16` | `16` | `20` | `0` | `0` |
| `RAI` | `109` | `8` | `9` | `22` | `18` | `22` | `14` | `16` | `0` | `0` |
| `ECE` | `142` | `1` | `6` | `25` | `22` | `30` | `27` | `20` | `5` | `6` |
| `ENC` | `98` | `5` | `4` | `24` | `21` | `17` | `14` | `13` | `0` | `0` |
| `IoT` | `95` | `2` | `4` | `18` | `14` | `21` | `18` | `18` | `0` | `0` |
| `EIC` | `82` | `0` | `1` | `5` | `10` | `12` | `23` | `17` | `10` | `4` |
| `ELX` | `25` | `3` | `1` | `5` | `4` | `6` | `2` | `3` | `0` | `1` |
| `EE` | `177` | `5` | `3` | `34` | `24` | `32` | `28` | `41` | `7` | `3` |
| `ME` | `164` | `5` | `5` | `26` | `24` | `31` | `40` | `30` | `3` | `0` |
| `ME-Hindi` | `77` | `4` | `7` | `19` | `11` | `22` | `7` | `7` | `0` | `0` |
| `CVL` | `165` | `7` | `3` | `17` | `29` | `39` | `44` | `26` | `0` | `0` |
| `ENV` | `73` | `4` | `2` | `11` | `13` | `16` | `11` | `16` | `0` | `0` |
| **Column Sum** | **`1,636`** | **`86`** | **`75`** | **`268`** | **`237`** | **`329`** | **`295`** | **`298`** | **`25`** | **`23`** |

### 14.4 Year Distribution
| Year | Papers | Share |
| --- | ---: | ---: |
| `2017` | `1` | `0.1%` |
| `2018` | `26` | `1.6%` |
| `2019` | `111` | `6.8%` |
| `2020` | `1` | `0.1%` |
| `2021` | `18` | `1.1%` |
| `2022` | `113` | `6.9%` |
| `2023` | `303` | `18.5%` |
| `2024` | `477` | `29.2%` |
| `2025` | `540` | `33.0%` |
| `2026` | `15` | `0.9%` |
| `Unknown` | `31` | `1.9%` |
| **Total** | **`1,636`** | **`100.0%`** |

### 14.5 Sample Real Records — Complete `RAI` Semester 5 (`22` papers)
| Paper ID | Subject | Course Code | Year | Filename | Tier |
| --- | --- | --- | --- | --- | --- |
| `rai-2604-1` | CAD / CAM | — | `2023` | `B.tech RAI 1.pdf` | `core` |
| `rai-3948-1` | CAD / CAM | — | `2024` | `scan 207.pdf` | `core` |
| `rai-5341-1` | CAD / CAM | `PCC-RAI-501/21` | `2025` | `41.pdf` | `core` |
| `env-2611-1` | Communication Systems | `PCC-RAI-504-21` | `2023` | `B.tech RAI8.pdf` | `core` |
| `rai-3542-1` | Communication Systems | — | `2024` | `Scan23.pdf` | `core` |
| `rai-5400-1` | Communication Systems | `PCC-RAI-504/21` | `2025` | `87.pdf` | `core` |
| `rai-2616-1` | Cyber Laws & Security | — | `2023` | `B.tech RAI21.pdf` | `elective` |
| `rai-3949-1` | Cyber Laws & Security | — | `2024` | `scan 208.pdf` | `elective` |
| `rai-5348-1` | Cyber Laws & Security | `OEC-RAI-502-21` | `2025` | `45.pdf` | `elective` |
| `rai-2606-1` | Digital Signal Processing | — | `2023` | `B.tech RAI3.pdf` | `core` |
| `rai-3946-1` | Digital Signal Processing | — | `2024` | `scan 205.pdf` | `core` |
| `rai-4126-1` | Digital Signal Processing | — | `2025` | `116.pdf` | `core` |
| `rai-5455-1` | Digital Signal Processing | `PCC-RAI-502/21` | `2025` | `136.pdf` | `core` |
| `rai-2608-1` | Machine Learning | — | `2023` | `B.tech RAI5.pdf` | `core` |
| `rai-3947-1` | Machine Learning | — | `2024` | `scan 206.pdf` | `core` |
| `rai-4082-1` | Machine Learning | — | `2025` | `78.pdf` | `core` |
| `rai-5421-1` | Machine Learning | `PCC-RAI-503/21` | `2025` | `105.pdf` | `core` |
| `env-2613-1` | Probability & Statistics | `BSC-RAI-501-21` | `2023` | `B.tech RAI10.pdf` | `core` |
| `rai-3950-1` | Probability & Statistics | — | `2024` | `scan 209.pdf` | `core` |
| `rai-4053-1` | Probability & Statistics | — | `2025` | `53.pdf` | `core` |
| `rai-5377-1` | Probability & Statistics | `BSC-RAI-501-21` | `2025` | `64.pdf` | `core` |
| `rai-5352-1` | Web Technology & Information Retrieval | `OEC-RAI-504-21` | `2025` | `49.pdf` | `elective` |

*(Notice `env-2611-1` and `env-2613-1` keep their legacy scrape IDs even after Page-1 OCR confirmed they belong to `RAI` Sem 5 — proof that `id` reflects origin scrape batch rather than current `branchId`.)*

### 14.6 Complete `Misc` (`semester: 0`) Registry (`23` verified entries)
Papers kept intentionally in `Misc` after PDF audit (`18` Under-CBS/2010 papers without printed semester, `2` dual-sem papers, and `3` M.Tech. papers):

| # | Branch | Paper ID | Subject | Course Code | Year |
| :---: | --- | --- | --- | --- | --- |
| 1 | `CSE` | `cse-3247-1` | Advanced Wireless & Mobile Networks | `MCS-18-212` | `2024` |
| 2 | `CSE` | `cse-1198-1` | Computer Architecture & Organization | `CE-401` | `Unknown` |
| 3 | `CSE` | `cse-1334-1` | Computer Architecture & Organization | `CE207C` | `Unknown` |
| 4 | `CSE` | `common-5647-1` | Discrete Mathematics | `MCS-18-101/CEP-101-V` | `2025` |
| 5 | `CSE` | `cse-1197-1` | Discrete Mathematics | `CE-203` | `Unknown` |
| 6 | `CSE` | `cse-1348-1` | Software Engineering | `CE-302` | `2019` |
| 7 | `CSE` | `cse-1339-1` | Software Testing | `CE-421` | `Unknown` |
| 8 | `CSE` | `cse-1221-1` | System Software Design | `CE-311` | `Unknown` |
| 9 | `CSE` | `cse-1196-1` | Unix & Shell Programming | `CE-308` | `Unknown` |
| 10 | `ECE` | `ece-1370-1` | Advanced Communication Networks | `MEC-101` | `2019` |
| 11 | `ECE` | `ece-1409-1` | Communication Systems | `ECE-301` | `Unknown` |
| 12 | `ECE` | `ece-1333-1` | Computer Networks | `EIC-306` | `Unknown` |
| 13 | `ECE` | `ece-1674-1` | Microwave & Radar Engineering | `ECE-312` | `2018` |
| 14 | `ECE` | `ece-1679-1` | Microwave & Radar Engineering | `ECE-312` | `2019` |
| 15 | `ECE` | `ece-1675-1` | Wireless & Mobile Communication | `ECE-310` | `2018` |
| 16 | `EE` | `ee-1578-1` | Analog Electronic Circuits | `E-211` | `Unknown` |
| 17 | `EE` | `ee-1599-1` | Electronic Instrumentation | `E-204` | `Unknown` |
| 18 | `EE` | `ee-1575-1` | Integrated Circuit Design | `E305` | `2018` |
| 19 | `EIC` | `eic-1331-1` | Computer Based Instrumentation | `EIC-308` | `Unknown` |
| 20 | `EIC` | `eic-1332-1` | Computer Networks | `EIC-306` | `Unknown` |
| 21 | `EIC` | `eic-1280-1` | EMEC | `EIC-207` | `Unknown` |
| 22 | `EIC` | `eic-1271-1` | Robotics Engineering and Automation | `EIC-408` | `Unknown` |
| 23 | `ELX` | `elx-1321-1` | Basics of Electronics Engineering | `E-101` | `Unknown` |

---

## 15. Scraper & Normalization Pipeline — `scrape_all.py` (`747` lines)

Source host: `https://dspace-jcboseust.refread.com` (mirrored once for offline independence).

### 15.1 Key Line Checkpoints
| Lines | Symbol | Responsibility |
| --- | --- | --- |
| `20–28` | Config | `BASE`, `ROOT`, `DATA_DIR`, `PAPERS_DIR`, SSL context |
| `29–145` | `BRANCHES` / `HANDLE_TO_BRANCH` | All 14 DSpace handle definitions |
| `146–203` | `TYPO_FIXES` | Common OCR & DSpace title spelling fixes |
| `204–268` | `CODE_TO_CANONICAL` | Ordered course-code → canonical subject rules (highest priority) |
| `269–455` | `CANONICAL_RULES` | Ordered keyword → canonical subject rules |
| `456–500` | Text helpers | `fetch`, `clean`, `slug_folder`, `ACRONYM_WORDS`, `SMALL_WORDS`, `UNICODE_CONFUSABLES`, `_match_kw` |
| `501–564` | `clean_subject_and_key` | Full normalization pipeline returning `(subject, canonicalKey)` |
| `565–596` | Metadata extractors | `extract_code`, `parse_semester`, `infer_year` |
| `597–699` | Crawler | `discover_branch_handles`, `process_item` |
| `700–747` | `main()` | Orchestrates concurrent fetch, disk layout, and `papers.json` output |

### 15.2 Subject Normalization Order (`clean_subject_and_key`)
1. HTML entity unescape + `UNICODE_CONFUSABLES` OCR lookalike normalization.
2. `TYPO_FIXES` dictionary pass.
3. **`CODE_TO_CANONICAL` lookup first** (critical ordering guards include `MC-04` before `MC-03`, `OEL-503`, `BSC-301-RAI` / `MTU-215`).
4. **Ordered `CANONICAL_RULES`** (`Linear Algebra`, `Mathematics-III/II`, and `Probability & Statistics` match before generic `Mathematics-I`).
5. Fallback acronym-preserving Title Case keeping `SMALL_WORDS` lowercase mid-phrase.

### 15.3 Official Syllabus & Page-1 PDF Audit History
- Cross-checked against official `jcboseust.ac.in` syllabi: `cse_2023`, `cse_aiml_2024`, `cse_ds_2020`, `it_2019`, `rai_2023`, `me_2023`, `me_hindi_2023`, `ece_2019`, `enc_2019`, `ee_2020`, `elx_2020`, `cvl_2021`, `iot_2026`, `env_2026`.
- Page-1 PDF OCR inspection corrected mis-titled DSpace records (`rai-3221-1`, `me-1168-1`, `cse-1231-1`, `cse-1257-1`, `eic-1338-1`, `eic-1326-1`), re-routed cross-branch batch misplacements (such as `env-2611-1` and `env-2613-1` into `RAI` Sem 5), deduplicated `20` entries (`1,606` → `1,586`), and isolated the `23` `Misc` records listed in §14.6.

---

## 16. Installed Global Skills (`56`) & Conflict Resolution

Global skills live under `/Users/pushkarkataria07/.gemini/config/skills/` (`56` total directories):

- **Color & Accessibility (`2`):** `accessible-color-system` *(custom skill built with `colorjs.io`, `@radix-ui/colors`, `@adobe/leonardo-contrast-colors`)*, `accessibility-engineering`
- **Typography Pack (`21`, from `jpoindexter/typography-skills`):** `type`, `type-foundations`, `typeface-anatomy`, `typeface-pairing`, `typeface-selection`, `hierarchy-and-scale`, `body-text-and-reading`, `microtypography`, `responsive-typography`, `ui-component-typography`, `editorial-web-typography`, `international-typography`, `color-and-icon-fonts`, `variable-fonts`, `font-loading-and-performance`, `design-token-generation`, `motion-typography`, `typography-accessibility`, `typography-audit`, `typography-critique`, `typography-layout-systems`
- **Frontend Design, Taste & Anti-Slop (`10`):** `react-bits`, `unslop`, `frontend-design`, `frontend-ui-engineering`, `design-system`, `design-taste-frontend`, `stitch-design-taste`, `ui-styling`, `ui-ux-pro-max`, `web-design-guidelines`
- **Motion & Animation (`8`):** `60fps-animation`, `accessible-animation`, `fixing-motion-performance`, `micro-interaction`, `motion-graphics`, `cinematic-ui`, `cartoon-3d-short`, `visual-motion-critic`
- **Engineering, Performance, QA & Workflows (`15`):** `gravitas`, `brainstorming`, `planning-and-task-breakdown`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `code-review-and-quality`, `code-simplification`, `performance-optimization`, `react-best-practices`, `security-and-hardening`, `mobile-design`, `browser-testing-with-devtools`, `aas-discover`, `antigravity-skills-manager`

### 16.1 Key Skill Conflict Resolutions
| Conflict | Winner | Rationale |
| --- | --- | --- |
| Display letter-spacing (`design-taste-frontend` tight vs `microtypography` restrained) | `microtypography` | Modest `-0.032em` on display only; `0` tracking on `<16px` UI copy |
| Fluid sizing (`vw`-only vs WCAG 1.4.4 zoom) | `typography-accessibility` | `rem + vw` inside `clamp()`, `0.75rem` (`12px`) floor, `min-height` controls |
| Font pairing | Unanimous | Self-hosted variable `Geist` + `JetBrains Mono` (no `Inter`, no UI serifs) |
| Anti-3-column dogma vs archive ergonomics | User / product need | Equal-width `3+2` dept grid, `3`-col folders / subjects / PDF tiles on desktop |
| Heading weight | User override | Selectively bolded (`720` titles, `700` `Counter`, `650` card/section titles, `400–500` elsewhere) |
| Light palette neutrality (`radix-slate` vs warm cream) | `accessible-color-system` + user feedback | Pure Neutral Zinc (`#ededef` / `#ffffff`, `C=0.0027`), zero cream, zero overcast blue fog |
| Theme toggle implementation | `react-bits` live registry | Unmodified `SquishSwitch` (not hand-rolled button) |

---

## 17. Chronological Design Evolution Log

1. **Single-branch prototype (`PYQRAI`) → Multi-branch portal (`YMCA-PYQ`):** Expanded from RAI-only prototype into all `13` visible B.Tech branches (`14` buckets with `Common`) with hidden `/admin` upload studio at `/admin`. *(Original `PYQRAI` left untouched on Desktop.)*
2. **Department-first IA:** Grouped branches into `5` departments, moved `RAI` under Mechanical and `EIC` under Electrical, removed the confusing landing-page "Common Year" card, and kept Sem 1–2 `Common` papers inside each branch's own semester view.
3. **Syllabus-aligned normalization & PDF audit:** Cross-checked `jcboseust.ac.in` syllabi, performed Page-1 PDF OCR checks, merged duplicate subjects, added `core` / `elective` tiering, isolated `23` `Misc` records, and added multi-select branch filter checkboxes.
4. **React 19 + Vite SPA & React Bits integration:** Replaced vanilla frontend with `ui/` SPA using unmodified React Bits components (`PillNav`, `Folder`, `SpotlightCard`, `BorderGlow`, `SpecularButton`, `FadeContent`, `AnimatedContent`). Moved `SpecularButton` strictly to the PDF modal to stay well under Chromium's WebGL context cap.
5. **Cursor & background iterations:** Tested and dropped `TargetCursor`, custom CSS halo, `ClickSpark`, `Magnet` (logo), `GlowCursor`, `Ribbons`, `SwarmCursor`, `SplashCursor`, `BlobCursor`, `GhostCursor`, `Noise`, `ShinyText`, `DecryptedText`, `StarBorder`, `BlurText`, `GlareHover`, `CountUp`, `CursorGrid`, and `DotField`. Settled on calm spring-damped **`Waves`** on desktop and pure CSS diagonal lines (`0%` GPU) on mobile/tablet/reduced motion.
6. **Search deduplication, About redesign & unslop pass:** Removed duplicate navbar/footer search triggers, moved `< Back to departments` outside/above `.about-shell`, fixed `searchOpen` sticky bug across `popstate` and mobile dock double-active bug, removed `01`–`05` card index badges, fixed singular/plural copy, and set `.chip` radius to `6px`.
7. **Accessible Color System (`Obsidian Slate` + `Pure Neutral Zinc`):** Installed `accessible-color-system` skill, audited dark/light palettes with `colorjs.io`, rejected washed `#f7f8fa`, cold `#e2e6ed`, and cream `#eeebe3`, raised dark `--ink-3` to `#8f98ab`, fixed `.check-box` dark contrast (`2.19:1` → `8.83:1`), and achieved `0` failing WCAG 2.2 pairs in both themes.
8. **Self-hosted variable typography:** Installed all `21` `jpoindexter/typography-skills` + `design-taste-frontend` + `stitch-design-taste`, removed Google Fonts CDN links, bundled variable `Geist` and `JetBrains Mono` in `ui/src/assets/fonts/` → `/rb-assets/`, added metric fallbacks, `rem + vw` fluid display scale, and verified WCAG 1.4.12 spacing override (`overflow: false`).
9. **Balanced 5-department grid, `Counter`, snappier folder dwell & selective bold headings:** Turned Home into equal-width `3+2` (`309px` desktop / `378px` tablet), increased navbar inner padding (`PillNav size="md"` inside `72px`), replaced `CountUp` with `Counter` (zero hover replay), tuned folder stationary dwell from `420ms`/`<8px` to `170ms`/`<6px`, and selectively bolded display headings (`720` / `700` / `650`).
10. **Full-stage transitions & `SquishSwitch` theme toggle:** Wrapped `pageHeaderNode` + `pageBodyNode` in `AnimatePresence mode="wait"` keyed by `pageKey` (excluding `hasQuery` so typing never drops focus!), added animated PDF modal, and replaced the static theme icon button with unmodified React Bits **`SquishSwitch`** from live `registry.json`.

12. **`FlipCard` 3D Moon/Sun coin, `LetterGlitch` background & slower silky transitions:** Installed unmodified React Bits **`FlipCard`** (`44×44` circular coin with physical `#14171f` dark/Moon and `#ffffff` light/Sun faces, drag/tilt/glare, `stiffness={140}`) and **`LetterGlitch`** (palette-matched slate/YMCA blue, `centerFade={0.76}`, omitted `backgroundColor` for true alpha transparency, `dpr <= 1.25`). Slowed `--ease` back to `cubic-bezier(0.22, 1, 0.36, 1)` with calm unhurried pacing: route exit `0.26s` + enter `0.46s` (`0.22s`/`0.36s` compact), inner tab/search swap `0.18s`/`0.34s`, modal `0.28s`/`0.38s`, theme cross-fade `320ms`.

13. **Scroll-linked background & full-screen header/body/footer proportions:** Added `rAF`-throttled passive scroll drift (`-Math.min(140, scrollY * 0.14)px`) on `.rb-bg-layer` (`height: calc(100lvh + 140px)` so top/bottom never gap), locked `html { background: var(--bg); overscroll-behavior-y: none; }`, bumped `.navbar` opacity to `95%` (zero smeared text on scroll), unified `.container` / `.reading-shell` / `.wide-shell` onto one `1200px` rail (`railDeltaL: 0`), compacted `.nav-inner` to `64px` (`65px` w/ border) and `.footer` from `289px` → `164px` (horizontal wrapped dept links), tightened `.bento-btn` (`166px` desktop / `148px` at `<=820px` height) so Home fits cleanly above the fold on both `1440×900` and `1280×800` with zero clipped footer.

14. **Balanced `LetterGlitch` boldness & crisp Retina phone background:** Dialed back desktop cursor burst from aggressive (`0.18`/`0.46`/`230`/`centerFade 0.22`) to a calmer sweet spot (`['#4b5568','#6cb4fe','#93c5fd']` dark, `['#71717a','#0055a4','#3b82f6']` light, `baseOpacity 0.13/0.11`, `glitchAmount 0.34`, `speed 0.5`, `cursorRadius 185`, `centerFade 0.46`). Fixed mobile background by switching from chunky blurry `dpr: 1` `15px` cells to crisp Retina `dpr <= 2` fine `11px` glyphs (`spacing 0.55`, `baseOpacity 0.12/0.10`, `centerFade 0.30`) and locking `.rb-bg-layer.is-compact` to `100lvh` with zero scroll-drift jitter. `prefers-reduced-motion` keeps `.static-grid-fallback` (`canvases: 0`).

15. **Zero-flash initial load & cached summary totals:** Pre-renders all 5 Home department cards with real branch counts (`dept.ids.length`), branch chips (`dept.ids`), and the `.masthead-stats` summary box on Frame 1 alongside the background canvas (never `0 branches` / `0 papers` / missing chips / popping stat box). Caches `{ total, byDept }` in `localStorage` (`ymca-pyq-totals-v1`) so reloads show exact numbers immediately on Frame 1 (`firstPaperCount: "339 papers"` at `t=111ms`). Adds `.loading-grid` / `.loading-tile` card skeletons for deep routes while `papers.json` loads and an inline theme-restore `<script>` in `ui/index.html` to stop light-mode dark-flash on reload.

16. **Balanced department branch grids (`data-count`) & TDZ fix:** Replaced `auto-fill minmax(268px, 1fr)` (which left empty ghost columns on `2`- and `3`-branch departments at `1200px`) with explicit symmetrical layouts: `2`-col for `2` (`computing`, `electrical`, `civil`) and `4` (`electronics`, `2×2`), `3`-col for `3` (`mechanical`), tablet `2+1` centered (`width: calc(50% - 9px)`), phone `1`-col. Also caught and removed a duplicate `loading-grid` `else if` accidentally placed before `let bodyContent` that caused a `ReferenceError` on cold `/#/dept/*` loads.

17. **Security hardening (`4043e5a`) & GitHub/Cloudflare deployment:** Hardened `server.py` (strict allowlist routing against macOS APFS case bypass, PBKDF2 `600k` iterations, `tokenVersion` logout revocation, `script-src 'self'` CSP, `do_HEAD`), `scrape_all.py` TLS verification, `admin.js` XSS escaping, `ui/public/theme-init.js`, and `safeDecode` in `App.jsx`. Deployed live to **https://ymca-pyq.pages.dev** via BLAKE3 deduplicated Cloudflare Pages uploads.

18. **Display typography (`Nugget`), lighter opaque chrome, folder lift fix & editorial polish (`ff28d38`):** Self-hosted `Nugget` (*Almairatype Studio*, BeFonts — personal use) across hero, inner headings, About title, and numerals (`Sem 1-8` native hyphen). Added `TextType` backspace cycling (`B.Tech Question Papers` ↔ `YMCA Exam Archive`), refined `[Crest] | YMCA PYQ • JCBOSEUST` lockup (`Geist` two-tone wordmark, tapered gradient divider, accent dot), opaque solid `--nav-bg` header (`#151922` / `#f6f6f8`, zero bleed-through), `01`–`05` card index numbers, safe `highlightMatch` search marks, `localStorage` bookmarks (`ymca-pyq-bookmarks-v1`), direct-DOM scroll progress bar (`scrollProgressRef`), unified single scroll listener, `Esc` clearing search & modal focus restoration, and fixed folder hover overflow + duplicate preview labels.

19. **Stack upgrades, dead-code purge, Lighthouse `100` & 73 PDF path fixes (`ff28d38`):** Upgraded to React `19.3.1`, Vite `8.4.4`, `@vitejs/plugin-react` `6.3.1`, Motion `15.0.3`, GSAP `3.15.1` (`0 vulnerabilities`), removed unused `react-router-dom` and 24 unused React Bits components, split vendor chunks (`125ms` build), compressed logo (`390 KB → 27.8 KB PNG → 5.8 KB WebP`), added `server.py` cached gzip + `ETag`/`304` + `Vary: Accept-Encoding` + `no-cache` bfcache + `Permissions-Policy` + `robots.txt` (**Mobile & Desktop Lighthouse `100/100/100/100/100`**), and canonicalized all 73 wrong-case PDF paths (`1,586 / 1,586` exact case-sensitive matches).

20. **Full-viewport mobile auto-fit headings & `YMCA PYQ` site-name metadata (`3ef0e29`):** Added `<FitHeading>` in `App.jsx` so every inner mobile heading (`≤ 720px`) auto-measures `Nugget` glyph width and fills **`~95%`** of the viewport width with balanced vertical height and exact subtitle clearance; fixed `.page-header:not(.is-home) .masthead-row > div { width: 100%; }`; added `og:site_name`, `application-name`, and `canonical` (`https://ymca-pyq.pages.dev/`) in `ui/index.html`.

21. **Passive mobile/tablet touch interaction on `LetterGlitch` (`43672b3`):** Switched `interactive={true}` on all viewports (`cursorRadius={isCompact ? 105 : 120}`) and added passive `touchstart`/`touchmove`/`touchend`/`touchcancel` listeners + `380–420 ms` `holdUntil` fade pulse so taps and finger drags animate background letters smoothly without blocking vertical scrolling. Verified live on `https://ymca-pyq.pages.dev`.

22. **Author bio, local `/admin` passcode rotation & Google Drive End-Sem PYQ audit (`7c75fbb`):** Added `Pushkar Kataria — Robotics & AI · 3rd Year (2028 Batch)` in About (mobile/tablet clearance above `.mobile-dock` and `.scroll-top-btn`). Rotated local `/admin` passcode hash inside gitignored `admin_config.json` (zero plaintext exposure). Audited 3 public Google Drive folders (`436` folders, `1,925` unique files), strictly filtering to End-Sem PYQs only, OCR'ing and visually inspecting scans, rotating 2 sideways Biology PDFs, canonicalizing path case, and adding **`+50` unique End-Sem PDFs** (`1,586 → 1,636`).

23. **Unified Sem 1–2 cross-branch view, full-width About/iPad headings & font preloading (`7c75fbb`):** Combined all Sem 1 (`86` papers) and Sem 2 (`75` papers) papers across branches with own-branch papers sorted first & highlighted (`Your branch`) plus a concise note. Added `<FitHeading mode="about">` for MacBook Air 13" and iPad Pro (`1024×1366`), refined balanced `5 | 13 | 1,636` hero stats card with slim condensed comma, added `preloadCriticalFonts()` + `Nugget Fallback` + `font/ttf` MIME + `ui/public/_headers` caching rules.

24. **Clean History API URLs & bug fixes (`51c8841`):** Replaced `#/` hash routing with clean History API URLs (`/`, `/about`, `/dept/...`, `/branch/...`, `?subject=` for literal `/` like `CAD / CAM`), auto-upgrading legacy `#/...` links via `history.replaceState`. Fixed reduced-motion dot-like comma, `searchLimit` reset on navigation, Safari `onBlur` click swallowing, trailing breadcrumb segment, dynamic `document.title`, and `server.py` SPA fallback.

25. **Zero `gsap`/`motion` optimization, inlined CSS & redundant file cleanup (`b28e16e`):** Upgraded `vite` to `8.4.5`; uninstalled `gsap` and `motion` (pure CSS `TextType` blink/glide, CSS 3D `FlipCard` coin, CSS `@keyframes` route/modal transitions gated by `hasNavigated` so initial LCP paints immediately at `opacity: 1`); lazy-split `Folder`, `BorderGlow`, and `SpecularButton`; inlined main CSS (`inlineMainCss()`) and theme-init `<script>` (SHA-256 CSP hash in `server.py`); deleted legacy `index.html`, `about.html`, `app.js`, `theme-init.js`, and `19` duplicate PDFs (`1,636 === 1,636` exact parity); resized `jcbust-logo.webp` to `64×66` (`2.7 KB`). Build shrank `490 → 35` modules (`117ms`), initial JS halved (`213.8 → 106.8 kB` gz), and Lighthouse insights (`render-blocking`, `cache`, `image-delivery`, `unused-css`, `errors-in-console`) all hit **`score=1`** both locally and live.

---

## 18. Verification Playbook, CDP Audit Suite & Troubleshooting

### 18.1 Automated Checks After Any Edit
```bash
# 1. Build SPA
cd /Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ/ui && PATH="/usr/local/bin:$PATH" npm run build

# 2. Verify zero "admin" leaks in public UI
grep -rni "admin" /Users/pushkarkataria07/.gemini/antigravity/scratch/YMCA-PYQ/ui/src/

# 3. Verify HTTP routes
for p in "/" "/about" "/dept/mechanical" "/branch/ECE" "/branch/RAI/sem/1/all" "/admin" "/data/papers.json" "/api/health" "/assets/jcbust-logo.webp"; do
  curl -s -o /dev/null -w "GET $p -> %{http_code}\n" "http://127.0.0.1:8787$p"
done
for p in "/admin_config.json" "/server.py" "/scrape_all.py" "/README.md" "/theme-init.js"; do
  curl -s -o /dev/null -w "GET $p -> %{http_code}\n" "http://127.0.0.1:8787$p"
done

# 4. Verify font serving & Content-Type
curl -sI "http://127.0.0.1:8787/rb-assets/geist-latin-wght-normal-BgDaEnEv.woff2" | grep -iE "^HTTP/|content-type|cache-control"
```

### 18.2 Preserved CDP Verification Suite (`scratch/ui-audit/`)
Location: `/Users/pushkarkataria07/.gemini/antigravity/brain/e5a028e7-0e91-41bc-951e-d8132affb01a/scratch/ui-audit/` (`10` `.mjs` scripts, `185` PNG captures):
- **`App.jsx` is `1,516` lines and `index.css` is `1,957` lines** with **`FlipCard`**, **`LetterGlitch`**, scroll-linked background drift, unified `1200px` rails, compact `64px`/`164px` header/footer proportions, and slower single-engine `motion/react` transitions (`cubic-bezier(0.22, 1, 0.36, 1)`):
  - **`verify_ratios_final.mjs` & `audit_ratios2.mjs` (latest CDP runs):** `errs: []`, `railDeltaL: 0` across header/body/footer on `1440×900`, `1280×800`, `820×960`, and `390×844`; Home dark & light fit `scrollH === 900` (`1440×900`) and `scrollH === 800` (`1280×800`); About fits `scrollH === 900` (`1440×900`); `ftrH: 164` (`ftrFullyVisible: true`, down from `289px`); `CSE Sem 5 /all` (`scrollH: 4,218px`) verifies `.rb-bg-layer` smoothly drifts `0 → -140px` (`bgCoversFull: true` at top, mid, and bottom!).
  - **`verify_flip_glitch.mjs` (latest CDP run):** `errs: []`, `extFonts: 0`, `coinW: 44 === coinH: 44 === pillH: 44`, `navH: 72`, `canvases: 1`, `glitchCanvas: 1280×960` transparent over both `#0c0e12` dark & `#ededef` light, `midFlip` genuine 3D `matrix3d(...)` spin, `routeSamples` silky `0.26s` exit (`1.00 → 0.00`) + `0.46s` enter (`0.32 → 1.00`), `searchCheck: { before: "searchInput", after: "searchInput", val: "cad" }`, `tabCheck: { sameHeaderNode: true }`, phone `390×844`: `coinW: 44`, `coinH: 44`, `gap: 193`, `canvases: 0`, `sw === iw`.
- `verify_smooth.mjs` — *(previous `RubberSegment` + `Waves` iteration)* `errs: []`, `segH: 44 === pillH: 44`
- `verify_switch.mjs` — *(previous `SquishSwitch` iteration)* dark/light toggle (`checked: "false" → "true"`), `navH: 72`, `wrapH: 44`, phone `390×844` `119px` clearance, `errs: []`, `sw === iw`
- `verify_waves.mjs` — `Waves` WebGL2 mount + `AnimatePresence` mid-transition opacity (`0.031374`) + Search focus kept across typing `"cad"`
- `verify_bold.mjs` — selective bold headings + `170ms`/`<6px` folder dwell sweep vs hold test
- `verify_unslop2.mjs` — search deduplication, `popstate` reset, mobile dock exclusivity, `/#/about` external back button
- `verify_polish.mjs` — balanced `3+2` desktop / `2+2+1` tablet dept card widths + `PillNav size="md"` padding
- `verify_stat.mjs` — `Counter` animating only `1,586`, zero hover replay (`hoverChanged: false`)
- `verify_type.mjs` — zero CDN fonts, self-hosted WOFF2 `200 OK`, WCAG 1.4.12 text-spacing override (`overflow: false`)
- `verify_palette.mjs` — Pure Neutral Zinc light mode & Obsidian Slate dark mode visual audit
- `verify_opt.mjs` / `verify_final.mjs` — baseline mobile/tablet/desktop optimization and regression suites

### 18.3 Untested Manual QA Items
Before any public release (if ever requested), manually verify:
1. Real **200% browser page zoom** on Chrome, Safari, and Firefox (reflow + sticky navbar height).
2. **Screen-reader traversal** (VoiceOver on macOS / iOS): `PillNav`, `SquishSwitch` aria-label toggle, `Folder` keyboard activation, PDF modal focus return, and `Counter` accessible text announcement.
3. **Slow-3G network throttling**: First-load perception while `data/papers.json` + variable WOFF2 fonts stream in.

### 18.4 Quick Troubleshooting Table
| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| `OSError: [Errno 48] Address already in use` | Existing `server.py` already owns `:8787` | Rebuild `ui/` only (`npm run build`); do not start a second server |
| Font/asset returns `404` | File placed in `ui/public/` instead of `ui/src/assets/` | Move to `ui/src/assets/` and reference via relative `url(...)` so Vite emits to `/rb-assets/` |
| `curl -sI` returns `501` | *(Fixed in `server.py`)* | `do_HEAD` is now implemented across static and API routes |
| Open browser still shows old UI | Browser tab cache or stale bundle | Hard-refresh (`Cmd+Shift+R`) |
| `npm: command not found` | zsh non-login shell missing `/usr/local/bin` | Prefix command with `PATH="/usr/local/bin:$PATH"` |
| Typing in search drops focus immediately | `hasQuery` leaked into `pageKey` | Keep `hasQuery` in `bodyKey` ONLY, never in `pageKey` |
| Folder flickers open crossing to navbar | Dwell timer bypassed or `openOn="hover"` set | Keep `openOn="click"` on `Folder` and `170ms` / `<6px` check in `.sem-item` |
| Light mode cards disappear or look tinted | Re-introduced rejected `#f7f8fa`, `#e2e6ed`, or `#eeebe3` | Restore Pure Neutral Zinc (`#ededef` / `#ffffff` / `#e4e4e7` / `#e1e1e5`) |
| `totalPapers` mismatch | *(Fixed — synced at `1,636`)* | Always keep `data.totalPapers === data.papers.length ===` disk PDF count |

---

*Built and maintained locally by **Pushkar Kataria** for B.Tech students at **J.C. Bose University of Science and Technology, YMCA (Faridabad)**. Zero external runtime dependencies.*
