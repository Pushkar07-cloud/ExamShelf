# YMCA PYQ — Project Report

**An Offline-Ready, High-Performance B.Tech Question Paper Archive for J.C. Bose University of Science & Technology, YMCA (Faridabad)**

| Field | Details |
| --- | --- |
| **Author** | **Pushkar Kataria** — B.Tech Robotics & AI, 3rd Year (2028 Batch) |
| **Institution** | J.C. Bose University of Science & Technology, YMCA, Faridabad |
| **Live Production URL** | https://ymca-pyq.pages.dev |
| **Source Repository** | https://github.com/Pushkar07-cloud/YMCA-PYQ (`main` at commit `c75f80f`+) |
| **Hosting & Analytics** | Cloudflare Pages (100% Static Edge) + Cookieless Cloudflare Web Analytics |
| **Report Date** | December 24, 2026 |

---

## 1. Executive Summary

**YMCA PYQ** solves a recurring campus problem: university question-paper portals often go offline, lag, or return inconsistent titles right before semester examinations. This project consolidates **1,636 verified, unique End-Sem B.Tech question papers (`1,654.55 MB`)** across **5 engineering departments, 13 visible B.Tech branches (+ shared `Common` pool), and 221 normalized subjects** into a fast, zero-backend web application served globally on Cloudflare Pages' edge network.

Every architectural choice favors **student speed, clarity, and reliability**:
- **Zero login, zero ads, zero paywalls, zero external CDN dependencies** — works 24/7 with unlimited bandwidth on Cloudflare Pages Free.
- **Zero runtime animation libraries** — pure React 19 + Vite 8.4.5 + GPU-composited CSS (`35` modules built in `99 ms`, `124.8 kB` gzipped initial JS including statically bundled `Folder` & `BorderGlow` for zero-flicker loads).
- **100 / 100 / 100 / 100 / 100** live Lighthouse scores (Mobile & Desktop: Performance, Accessibility, Best Practices, SEO, and Agentic Browsing), with real-user median **LCP of `516 ms`**.
- **Strict security separation** — paper uploads and archive management live exclusively in a local-only Python admin studio (`127.0.0.1:8787/admin`) that is never deployed to the public internet.

### Headline Project Metrics

| Metric | Value | Notes |
| --- | ---: | --- |
| **Unique End-Sem Papers** | **1,636** | 1,586 DSpace mirror + 50 verified Google Drive End-Sem PYQs |
| **Archive Storage Size** | **1,654.55 MB** | Avg **`1.01 MB`/PDF**, largest **`7.05 MB`** (well under 25 MiB limit) |
| **Departments / Branches** | **5 / 13** | + 1 hidden `Common` pool (14 storage buckets total) |
| **Normalized Subjects** | **221** | Mapped to 217 cross-branch `canonicalKey` buckets |
| **Exam Years Covered** | **2017–2026** | + 31 undated archival papers (`Unknown`) |
| **Core / Elective Split** | **1,297 / 339** | 79.3% Core · 20.7% Elective |
| **Build Modules / Time** | **35 / 99 ms** | Down from 490 modules after removing `gsap` and `motion` |
| **Initial JS (gzipped)** | **124.8 kB** | Includes static `Folder` & `BorderGlow` (`56.92 kB` app + `67.88 kB` React 19) |
| **Logo Image Footprint** | **2.7 KB WebP** | Reduced **`-99.3%`** from original 390 KB PNG |
| **Service Worker Precache** | **`ymca-pyq-app-578ead9b`** | App shell + JS/font precache + up to 25 offline PDFs (`ymca-pyq-pdfs-v1`) |
| **Real-User LCP (P50 / P75)** | **516 / 518 ms** | Nearly **5× faster** than Google's 2,500 ms "Good" target |
| **Monthly Hosting Cost** | **$0 (Free)** | Unlimited static bandwidth & requests on Cloudflare Pages |

---

## 2. Problem Statement & Goals

### Problems Identified
1. **Unreliable Access:** Official DSpace servers frequently throttle or go down during exam weeks.
2. **Poor Discoverability:** Papers are scattered across misnamed PDFs (`87.pdf`, `scan 207.pdf`), duplicate uploads, cross-branch misplacements, and mixed-university files.
3. **First-Year Confusion:** First-year students often opened a single branch folder (e.g., `RAI` or `ECE`), saw only a handful of papers, and assumed the website was incomplete—missing common Sem 1–2 papers shared across branches.
4. **Mobile Usability:** Dense academic portals frequently fail on phones with cramped typography, broken headers, slow font loading, and awkward navigation.

### Engineering Objectives
- Mirror and audit **strictly unique, verified End-Sem PYQs** (excluding sessionals, notes, solved guides, lab sheets, and wrong-university files).
- Deliver **instant, client-side search & browsing** with zero server dependency at runtime.
- Achieve **WCAG 2.2 AA+ accessibility** in both Dark and Light themes.
- Maintain **top-tier Core Web Vitals** on budget Android phones and university Wi-Fi.
- Isolate administrative uploads strictly to the maintainer's local machine.

---

## 3. Complete Feature Overview

### Student-Facing Portal (`https://ymca-pyq.pages.dev`)
- **Department-First Hierarchy:** `Home (5 Departments)` → `Department (Branches)` → `Branch (Semester Folders)` → `Subject / All Papers` → `PDF Preview Modal`.
- **Unified Semester 1 & 2 View:** Every non-`Common` branch displays **all Sem 1 (`86` papers) and Sem 2 (`75` papers)** papers across all branches in one list—never hidden behind a separate tab. The student's own branch papers appear **first and highlighted** (`Your branch`), accompanied by a concise note explaining shared first-year papers.
- **Cross-Branch Subject Matching (Sem 3–8):** Toggle cleanly between `Branch Papers` and `Other Branches` sharing the exact same normalized `canonicalKey`, regardless of course-code variations.
- **Core vs. Elective Disclosure:** Semesters with more than 8 subjects surface core papers first and tuck electives behind a clean expandable toggle.
- **Multi-Field Scored Search:** Matches subject names, course codes, titles, branches, exam years, and filenames across the entire 1,636-paper index in milliseconds, with:
  - Scope toggle (`In <branch>` vs. `All departments`)
  - Multi-select branch filter pills (e.g., `CSE` + `RAI`)
  - Safe search-term highlighting (`highlightMatch`)
  - Chunked pagination (`90` results per step)
  - Keyboard shortcuts (`/` to focus search, `Esc` to close modal or clear search)
- **Clean History API URLs (No `#/`):** Routes use clean paths (`/`, `/about`, `/dept/mechanical`, `/branch/ECE`, `/branch/RAI/sem/1/all`), auto-upgrade legacy `#/...` links via `history.replaceState`, and safely encode literal slashes (e.g., `?subject=CAD%20%2F%20CAM`).
- **In-Browser PDF Preview & Download:** Embedded PDF modal with `Open in tab`, `Download PDF` (lazy-loaded `SpecularButton` on desktop, native link on mobile, zero duplicate fetch on download), keyboard `Escape` + phone/browser `Back` dismissal, proper `role="dialog"` + `aria-labelledby="modalPaperTitle"`, background `inert` trapping (`<header>`, `<main>`, `<footer>`, `.mobile-dock`, `.scroll-top-btn`), and focus restoration.
- **PWA & Offline Support:** Installable web app (`manifest.webmanifest`, `icon-{180,192,512}.png`, `/about` install prompt row) with build-time JS/font precaching (`sw.js`, HTML-only app-route `/` caching) and network-first caching for up to **25 recently opened PDFs**.
- **Local Bookmarks, Recently Opened & Exam Countdown:** Client-side `localStorage` persistence with zero accounts — saved bookmarks (`ymca-pyq-bookmarks-v1`, deterministic filename-hash IDs for new entries), Home **`Recently opened`** history, and optional **`End-Sem countdown`** widget (`today` → `+365 days`, profanity filter incl. English/Hinglish terms, RFC 5545 `DTSTAMP` `.ics` calendar export).
- **Zero-Flicker Navigation & Motion:** Statically bundled `Folder` & `BorderGlow`, `BRANCH_META` frame-1 headers, `papers.json` preload, route-matched shimmer skeletons, native mobile pull-to-refresh, soft non-zoom fade transitions (`nav-soft-fade`), single-Tab decorative `Folder` icons, paused `LetterGlitch` while the PDF modal is open, and WebGL context-loss recovery.
- **Adaptive Device Navigation:**
  - **Mobile Phones (`≤ 640px`):** Floating 4-tab bottom dock — `Back` | **`Home`** (house icon) | `Search` | `About`.
  - **Tablets (`≤ 1024px`):** Centered top pill nav — **`Home`** | `Search` | `About`.
  - **Laptops & Desktops (`> 1024px`):** Centered top pill nav — **`Departments`** | `Search` | `About`.
- **Dual Calibrated Themes:** Dark (`Obsidian Slate`) and Light (`Pure Neutral Zinc`) toggled via a **pure-CSS 3D flipping Moon/Sun coin** (`FlipCard`), persisted with an inline SHA-256-verified script to prevent white/dark flashes on load.
- **Expressive Responsive Typography:** Self-hosted `Nugget` display font with metric-matched condensed fallback and automatic `<FitHeading>` scaling across mobile (`≤ 720px`), iPad Pro (`1024×1366`), and laptop (`1280×800` / `1440×900`) viewports, paired with variable `Geist` (UI) and `JetBrains Mono` (course codes).
- **Interactive Calibrated Background:** Subtle `LetterGlitch` matrix reacting smoothly to desktop cursors and passive mobile/tablet touch gestures (zero scroll blocking), automatically disabled under `prefers-reduced-motion: reduce`.
- **Author Attribution (`/about`):** Credits **Pushkar Kataria — Robotics & AI · 3rd Year (2028 Batch)** with full mobile/tablet clearance above the dock and scroll-to-top button.

### Maintainer-Only Local Studio (`http://127.0.0.1:8787/admin`)
- Pure Python standard-library backend (`server.py`) — zero third-party Python dependencies.
- Hidden `/admin` studio with tabbed workflow: **Upload PDF**, **Manage Papers** (filter & delete), and **Passcode** rotation.
- **Never deployed to Cloudflare Pages** — students cannot see, reach, or upload through the public site.

---

## 4. Visual Showcase Across Devices & Themes

### Desktop (`1280×800`) — Dark & Light Modes

| Dark Mode (`Obsidian Slate`, commit `54b63ad`) | Light Mode (`Pure Neutral Zinc`) |
| :---: | :---: |
| ![Desktop Dark Mode](./assets/report-desktop-dark.png) | ![Desktop Light Mode](./assets/report-desktop-light.png) |

### Tablet (`820×1080`) & Mobile (`390×844`)

| Tablet Dark (`Home` pill nav, `54b63ad`) | Mobile Dark (`Home` dock, `54b63ad`) | Mobile Light |
| :---: | :---: | :---: |
| ![Tablet Dark Mode](./assets/report-tablet-dark.png) | ![Mobile Dark Mode](./assets/report-mobile-dark.png) | ![Mobile Light Mode](./assets/report-mobile-light.png) |

*(Note: Visual captures below were taken during the initial release milestone `54b63ad`; the UI layout and themes remain consistent with subsequent PWA, transition, accessibility, and Agentic Browsing updates.)*

---

## 5. System Architecture & Data Flow

### 5.1 Dual-Environment Architecture (Public Edge vs. Local Admin)

```mermaid
flowchart TD
  Student["Student Browser (Mobile / Tablet / Desktop)"]
  Maintainer["Maintainer Laptop (127.0.0.1 only)"]

  subgraph CF["Cloudflare Pages Edge (Public, 24/7, Free)"]
    HTML["index.html (89.2 KB w/ Inlined CSS & Beacon)"]
    Assets["/rb-assets/* (Immutable JS, Lazy Chunks, Fonts)"]
    Catalog["/data/papers.json (1,636 Records)"]
    PDFStore["/papers/* (1,636 PDFs, 1.65 GB)"]
    SW["sw.js + manifest.webmanifest + llms.txt + /.well-known/*"]
    Beacon["Cloudflare Web Analytics (Cookieless)"]
  end

  subgraph Local["Local Machine Only (Never Deployed)"]
    PySrv["server.py (stdlib Python, Range, Gzip, ETag)"]
    AdminUI["/admin Studio (admin.html, admin.js, styles.css)"]
    Cfg["admin_config.json (chmod 0600, PBKDF2 + HMAC)"]
    Repo["GitHub Repo: Pushkar07-cloud/YMCA-PYQ"]
  end

  Student -->|"HTTPS GET"| HTML
  Student -->|"Immutable Cache"| Assets
  Student -->|"Client Search Index"| Catalog
  Student -->|"Range / PDF Download"| PDFStore
  HTML -.->|"Anonymous Vital Metrics"| Beacon

  Maintainer -->|"POST/DELETE + Bearer Token"| PySrv
  PySrv --> AdminUI
  PySrv --> Cfg
  PySrv -->|"Atomic Update"| Catalog
  Maintainer -->|"wrangler pages deploy"| CF
  Maintainer -->|"git push origin main"| Repo
```

### 5.2 Clean History API Navigation Flow

```mermaid
flowchart LR
  Home["/ (5 Departments)"] --> Dept["/dept/:deptId (Branches)"]
  Dept --> Branch["/branch/:branchId (Lazy Semester Folders)"]
  Branch --> SemFY["/branch/:id/sem/1 or 2 (Unified All-Branch List)"]
  Branch --> SemUpper["/branch/:id/sem/3-8 (Core / Elective Subjects)"]
  SemUpper --> Subj["/branch/:id/sem/:s?subject=name (Branch | Other)"]
  SemUpper --> AllFlat["/branch/:id/sem/:s/all (Flat Grid)"]
  Home --> Search["Live Client Search (/ shortcut)"]
  Home --> About["/about (Author & Stats)"]
  SemFY --> Modal["PDF Preview Modal (Lazy SpecularButton)"]
  Subj --> Modal
  AllFlat --> Modal
  Search --> Modal
```

### 5.3 Local Admin Upload & Production Publish Sequence

```mermaid
sequenceDiagram
  actor Owner as Maintainer (Pushkar)
  participant Admin as Local /admin UI
  participant Srv as server.py (127.0.0.1:8787)
  participant Disk as Local papers/ & papers.json
  participant CF as Cloudflare Pages Edge

  Owner->>Admin: Enter passcode
  Admin->>Srv: POST /api/admin/login (rate-limited)
  Srv-->>Admin: 200 OK (HMAC-SHA256 Bearer Token, 24h)
  Owner->>Admin: Upload PDF + branch/sem/subject/year
  Admin->>Srv: POST /api/admin/upload (multipart, max 25 MB)
  Srv->>Srv: Verify %PDF header & sanitize path
  Srv->>Disk: Save PDF & atomic os.replace papers.json
  Srv-->>Admin: 201 Created (updated totalPapers)
  Owner->>CF: Sync stage & wrangler pages deploy
  CF-->>Owner: Live update on ymca-pyq.pages.dev (analytics preserved)
```

---

## 6. Archive Dataset & Statistical Graphs

All charts below are generated directly from the verified production catalog `data/papers.json` (**1,636 unique End-Sem PDFs**, exact 1:1 parity across `papers.json`, local `papers/`, and Cloudflare Pages staging).

### 6.1 Papers by Department (1,502 Branch-Assigned + 134 Shared `Common` Pool)

```mermaid
xychart-beta
  title "Indexed Papers by Department and Shared Pool (Total: 1,636)"
  x-axis ["Electronics", "Mechanical", "Computer", "Electrical", "Civil & Env", "Common Pool"]
  y-axis "Papers" 0 --> 400
  bar [360, 350, 295, 259, 238, 134]
```

### 6.2 Papers by Individual Branch (All 14 Storage Buckets)

```mermaid
xychart-beta
  title "Indexed Papers per Branch Bucket (Total: 1,636)"
  x-axis ["CSE", "EE", "CVL", "ME", "ECE", "Common", "RAI", "ENC", "IoT", "EIC", "ME-Hi", "ENV", "IT", "ELX"]
  y-axis "Papers" 0 --> 250
  bar [223, 177, 165, 164, 142, 134, 109, 98, 95, 82, 77, 73, 72, 25]
```

### 6.3 Papers by Semester (`S1–S8` & `Misc`)

```mermaid
xychart-beta
  title "Distribution of Question Papers by Semester"
  x-axis ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "Misc"]
  y-axis "Papers" 0 --> 360
  bar [86, 75, 268, 237, 329, 295, 298, 25, 23]
```

### 6.4 Papers by Exam Year (2017–2026 & Unknown)

```mermaid
xychart-beta
  title "Archive Growth by Exam Year (2023-2025 represent 80.7%)"
  x-axis ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026", "Unk"]
  y-axis "Papers" 0 --> 580
  bar [1, 26, 111, 1, 18, 113, 303, 477, 540, 15, 31]
```

### 6.5 Complete Branch × Semester Matrix

| Branch ID | Department (UI) | Total | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | Misc |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Common` | *(Hidden Shared Pool)* | **134** | 38 | 22 | 22 | 7 | 18 | 11 | 16 | 0 | 0 |
| `CSE` | Computer Engineering | **223** | 4 | 6 | 28 | 34 | 47 | 40 | 55 | 0 | 9 |
| `IT` | Computer Engineering | **72** | 0 | 2 | 12 | 6 | 16 | 16 | 20 | 0 | 0 |
| `RAI` | Mechanical Engineering | **109** | 8 | 9 | 22 | 18 | 22 | 14 | 16 | 0 | 0 |
| `ME` | Mechanical Engineering | **164** | 5 | 5 | 26 | 24 | 31 | 40 | 30 | 3 | 0 |
| `ME-Hindi` | Mechanical Engineering | **77** | 4 | 7 | 19 | 11 | 22 | 7 | 7 | 0 | 0 |
| `ECE` | Electronics Engineering | **142** | 1 | 6 | 25 | 22 | 30 | 27 | 20 | 5 | 6 |
| `ENC` | Electronics Engineering | **98** | 5 | 4 | 24 | 21 | 17 | 14 | 13 | 0 | 0 |
| `IoT` | Electronics Engineering | **95** | 2 | 4 | 18 | 14 | 21 | 18 | 18 | 0 | 0 |
| `ELX` | Electronics Engineering | **25** | 3 | 1 | 5 | 4 | 6 | 2 | 3 | 0 | 1 |
| `EE` | Electrical Engineering | **177** | 5 | 3 | 34 | 24 | 32 | 28 | 41 | 7 | 3 |
| `EIC` | Electrical Engineering | **82** | 0 | 1 | 5 | 10 | 12 | 23 | 17 | 10 | 4 |
| `CVL` | Civil & Environmental | **165** | 7 | 3 | 17 | 29 | 39 | 44 | 26 | 0 | 0 |
| `ENV` | Civil & Environmental | **73** | 4 | 2 | 11 | 13 | 16 | 11 | 16 | 0 | 0 |
| **Total** | **5 Depts (13 + 1)** | **1,636** | **86** | **75** | **268** | **237** | **329** | **295** | **298** | **25** | **23** |

### 6.6 Data Curation & Quality Assurance Pipeline
1. **Initial DSpace Mirror (`scrape_all.py`):** Crawled all 14 JCBOSEUST DSpace handles, normalized OCR confusables and course codes (`CODE_TO_CANONICAL` + `CANONICAL_RULES`), cross-checked official `jcboseust.ac.in` syllabi, and isolated 23 valid undated/CBS/M.Tech papers in `Misc`.
2. **Google Drive End-Sem Audit (3 Public Folders):** Scanned **436 folders / 1,925 unique files** with 0 errors. Strictly kept **End-Sem PYQs only** (discarding sessionals, notes, labs, solved guides, and wrong-university files). SHA-256 deduplicated against the existing archive, visually inspected all **112 candidate PDFs** via contact sheets, dropped duplicate scans, rotated 2 sideways Biology PDFs (`+90°` CW), and added **`+50` unique End-Sem PDFs** (`1,586 → 1,636`).
3. **File Hygiene & Parity:** Removed `19` unindexed byte-identical duplicate PDFs, canonicalized every single path to exact disk case (`0` mismatches; `1,636 === 1,636 === 1,636`), reclassified `3` legacy `Environmental Chemistry` records into `Environmental Chemistry & Climate` (`env-5443-1`, `env-3967-1`, `env-2609-1`), and extracted `12` previously blank course codes (`EC-402/404/502/601/602`, `EE-IOT-501/601/602/701`, `EE-IOT-EL-701`).

---

## 7. Technology Stack & Component Architecture

| Layer | Technology | Version / Size | Purpose |
| --- | --- | --- | --- |
| **UI Framework** | React + ReactDOM | `19.3.1` (`67.9 kB` gz) | Component SPA (only runtime dependency) |
| **Bundler** | Vite + `@vitejs/plugin-react` | `8.4.5` / `6.3.1` | 99 ms builds, `inlineMainCss()`, `preloadCriticalFonts()`, `injectSwPrecache()` |
| **Animations** | Pure GPU CSS | `0 B` extra JS | Replaced `gsap` & `motion` entirely (3D flip, blink, soft fade/modal transitions) |
| **Routing** | Native History API | `0 B` extra JS | Clean URLs without `#/`, auto-upgrade legacy hashes |
| **Local Backend** | Python 3 stdlib (`server.py`) | `894` lines | HTTP `Range` PDFs, `do_HEAD`, gzip/`ETag`, `/admin` API, explicit `.well-known` allowlist |
| **Crawler** | Python 3 (`scrape_all.py`) | `954` lines | DSpace scraper, override/tombstone preservation, shrink guards, atomic `.tmp` writes |
| **Fonts** | Geist, JetBrains Mono, Nugget | Self-hosted (`121.7 kB` total) | Zero Google Fonts CDN calls; preloaded critical fonts |
| **Hosting** | Cloudflare Pages | Free Static Tier | Global edge CDN, unlimited bandwidth & static requests |
| **Analytics** | Cloudflare Web Analytics | Free, Cookieless | Privacy-first visits, pages, referrers, Core Web Vitals |

**Dependencies Eliminated:** `gsap`, `motion`, `react-router-dom`, `three`, legacy root vanilla files (`index.html`, `about.html`, `app.js`), `theme-init.js` (inlined with SHA-256 CSP), and 26 unused UI components (`npm audit`: **0 vulnerabilities**).

### Active Component Inventory (9 Total — Static Zero-Flicker Shell + Lazy Modal Button)
- **Eager (Loaded for zero-flicker navigation):** `LetterGlitch` (WebGL context recovery + modal pause), `TextType`, `FlipCard`, `PillNav`, `SpotlightCard` (hover/lit scroll gating), `Counter`, `BorderGlow`, `Folder` (`decorative` single Tab stop).
- **Lazy-Split (`React.lazy`):** `SpecularButton` (`3.94 kB` gz, desktop PDF modal only).

---

## 8. Performance Optimization & Benchmark Graphs

### 8.1 Mobile Lighthouse Progression (`Before` → `Release` → `Final Local` → `Live`)

```mermaid
xychart-beta
  title "Unused JavaScript Audit Savings (KiB, Lower is Better)"
  x-axis ["Initial Baseline", "Pre-Diet Release", "Final Local (Mob)", "Final Local (Desk)", "Live (Mob)", "Live (Desk)"]
  y-axis "Unused JS (KiB)" 0 --> 370
  bar [348, 106, 33, 29, 33, 29]
```

```mermaid
xychart-beta
  title "Page Speed Metrics in Seconds (Lower is Better)"
  x-axis ["Baseline Mob", "Release Mob", "Final Local Mob", "Live Mob", "Live Desk", "Final Local Desk"]
  y-axis "Seconds" 0 --> 2.6
  line [1.2, 0.9, 0.8, 1.0, 0.5, 0.4]
  bar [2.4, 1.5, 1.2, 1.5, 0.6, 0.4]
```

*(Line = Largest Contentful Paint / FCP; Bar = Speed Index.)*

### 8.2 Full Lighthouse Audit Matrix

| Run | Perf | A11y | Best Pract. | SEO | Agentic | FCP | LCP | TBT | CLS | SI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Baseline Mobile** | 100 | 100 | 100 | 100 | — | 1.2 s | 1.2 s | 0 ms | 0.006 | 2.4 s |
| **Final Local Mobile (`4881493`)** | **100** | **100** | **100** | **100** | **100** | **0.8 s** | **0.8 s** | **0 ms** | **0** | **1.3 s** |
| **Live Mobile (`c2ff1ee`)** | **100** | **100** | **100** | **100** | **100** | **1.0 s** | **1.0 s** | **70 ms** | **0** | **2.2 s** |
| **Live Desktop (`c2ff1ee`)** | **100** | **100** | **100** | **100** | **100** | **0.6 s** | **0.6 s** | **0 ms** | **0** | **0.6 s** |

### 8.3 Key Engineering Wins
1. **Eliminated `gsap` & `motion`:** Rewrote `TextType`, `FlipCard`, route transitions, and modal transitions in pure CSS — shrank build from `490 → 35` modules and halved initial gzipped JS (`213.8 kB → 106.8 kB`).
2. **Inlined Main CSS & Theme Init:** Eliminated both render-blocking HTTP requests (`render-blocking-insight: 0 → 1`), preserving strict CSP via SHA-256 hash locally.
3. **First-Paint LCP Gate (`hasNavigated`):** Gated CSS entrance animations so initial load paints immediately at `opacity: 1` (resolved a `3.3 s` mobile LCP regression caught during QA).
4. **Asset Compression:** Official university crest shrunk `390 KB PNG → 27.8 KB PNG fallback → 2.7 KB 64×66 WebP` (`-99.3%`), fixing `image-delivery-insight`.
5. **Edge Caching (`_headers`):** `immutable` 1-year caching for hashed `/rb-assets/*`, 30-day stale-while-revalidate for `/assets/*`, 1-hour SWR for `papers.json`, and `no-cache` for HTML.
6. **Real-User Telemetry Verified:** Live Cloudflare Web Analytics recorded **`LCP P50 = 516 ms`** and **`LCP P75 = 518 ms`** (4/5 initial loads Good; 1 outlier at `11,140 ms` from a slow/background load, confirmed zero code regression via 13-second `PerformanceObserver` test yielding `484 ms`).

---

## 9. Accessibility & Design System (WCAG 2.2 AA/AAA)

Both color themes were mathematically verified with `colorjs.io` (OKLCH + WCAG 2.1 contrast + ΔE 2000) — **0 failing pairs** (< 4.5:1) across either theme:

| Token | Dark (`Obsidian Slate`) | Contrast vs Canvas / Card | Light (`Pure Neutral Zinc`) | Contrast vs Canvas / Card |
| --- | --- | ---: | --- | ---: |
| `--bg` (Canvas) | `#0c0e12` | ΔE 2000 = `3.99` | `#ededef` | ΔE 2000 = `3.79` |
| `--surface` (Card) | `#14171f` | — | `#ffffff` | — |
| `--ink` (Primary) | `#eef0f5` | `16.94:1` / `15.71:1` | `#09090b` | `17.02:1` / `19.90:1` |
| `--ink-2` (Secondary) | `#b2b9c7` | `9.80:1` / `9.09:1` | `#3f3f46` | `8.93:1` / `10.44:1` |
| `--ink-3` (Muted) | `#8f98ab` | `6.67:1` / `6.18:1` | `#52525b` | `6.61:1` / `7.73:1` |
| `--accent` (YMCA Blue) | `#6cb4fe` | `8.83:1` / `8.19:1` | `#0055a4` | `6.33:1` / `7.41:1` |

- **WCAG 1.4.4 (Resize Text):** Fluid `clamp()` uses `rem + vw` with no viewport zoom lock.
- **WCAG 1.4.12 (Text Spacing):** `min-height` controls prevent clipping under spacing overrides; strict `0.75rem` minimum floor.
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables transitions, WebGL canvases, and `LetterGlitch` (rendering a static 0%-GPU CSS grid fallback) and preserves crisp static formatted numbers (`renderFormattedNumber`).
- **Keyboard & Focus:** Logical focus rings, `/` & `Esc` shortcuts, modal focus management, and semantic landmarks.

---

## 10. Security, Privacy & Reliability

- **Zero Public Backend Exposure:** Cloudflare Pages hosts only static read-only files (`_headers`, `assets/`, `data/`, `index.html`, `llms.txt`, `manifest.webmanifest`, `papers/`, `rb-assets/`, `robots.txt`, `sw.js`, `.well-known/{ard,ai-catalog}.json`). `server.py`, `admin.html`, `admin.js`, and `admin_config.json` are never uploaded.
- **Hardened Local Admin (`server.py`):**
  - Binds strictly to `127.0.0.1`; works cleanly on fresh installs (`read_index_safe()`).
  - Salted **PBKDF2-SHA256 (`600,000` iterations)** passcode hash in gitignored `admin_config.json` (`chmod 0600`), exact whitespace handling on save/login/`--set-password`, HTTP `409` on change while `YMCA_PYQ_ADMIN_KEY` is set, and `isDefaultPassword: True` for generated defaults.
  - **HMAC-SHA256** expiring bearer tokens (`24h` TTL) with UTF-8 `compare_digest` and `tokenVersion` revocation on logout and passcode rotation.
  - Atomic login rate limiting (`10` failures / `60s`), `%PDF` magic-byte upload validation, `25 MB` cap, branch-scoped `removed` tombstones on delete, case-insensitive static allowlist against APFS bypass, explicit `.well-known` allowlist (blocking other hidden files), and `os.path.realpath` traversal containment.
- **Security Headers (`_headers` + `server.py`):** Production & local `Content-Security-Policy` (allowing `'self'`, SHA-256 inline theme-init script, `'unsafe-inline'` styles, and Cloudflare Web Analytics origins in production), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Repository Privacy:** `.wrangler/` is gitignored and removed from HEAD (`9c406c0`; older pre-`9c406c0` commits remain in history if public, containing no tokens/passcodes). Zero plaintext passcode occurrences and zero `admin` matches in `ui/src/`.
- **Student Privacy:** Cookieless Cloudflare Web Analytics — zero cookies, zero fingerprinting, zero login, zero personal data collected.

---

## 11. Deployment, Scaling Limits & Operations

| Resource | Cloudflare Pages Free Limit | Current Usage | Headroom |
| --- | --- | --- | --- |
| **Bandwidth & PDF Downloads** | **Unlimited** | All `1,636` PDFs | Unlimited |
| **Static Visitor Requests** | **Unlimited** | Pure static SPA | Unlimited |
| **Files per Deployment** | `20,000` files | `1,658` files | **~18,342 files** |
| **Max Single File Size** | `25 MiB` | `7.05 MB` largest PDF | **~18 MB margin** |
| **Account Projects** | `100` projects | `2` (`ymca-pyq`, `ymca-rai`) | `98` projects |

- **Production Link:** https://ymca-pyq.pages.dev *(permanent, points automatically to latest deployment from `c75f80f` with patched `papers.json` synced)*.
- **Cloudflare Web Analytics:** Enabled on `ymca-pyq` (`site_tag: f3aa031f93e44c03ba7a34b0983f43a8`) — persists automatically across every future deployment.
- **Repository Hygiene:** Duplicate Vercel project disconnected/deleted; obsolete `pyqrai` Cloudflare project removed (only `ymca-pyq` and `ymca-rai` remain); repo-local Git author set to `Pushkar07-cloud`.
- **Availability:** 24/7 global edge serving with zero sleep mode, zero cold starts, and zero reliance on the maintainer's laptop being online.

---

## 12. Key Milestones & Git Commit Timeline

| Commit | Milestone |
| --- | --- |
| `6c597f9` | Initial multi-branch YMCA PYQ archive portal (React + Vite + stdlib Python) |
| `4043e5a` | Security hardening (allowlist routing, PBKDF2 600k, CSP, scraper TLS, XSS fixes) |
| `ff28d38` | `Nugget` display typography, opaque header, WebP crest, Vite 8, 73 PDF path fixes |
| `3ef0e29` | Full-viewport auto-fit mobile headings (`FitHeading`) & `YMCA PYQ` metadata |
| `43672b3` | Passive touch interaction on `LetterGlitch` background for mobile/tablet |
| `64f8ad0` | Technical README manual synchronization |
| `7c75fbb` | Pushkar Kataria bio, `+50` Drive End-Sem PDFs (`1,636`), unified Sem 1–2, font preloading |
| `51c8841` | Clean History API URLs (no `#/`), `CAD / CAM` route fix, reduced-motion comma, titles |
| `b28e16e` | Removed `gsap`/`motion`, inlined CSS & theme-init, pruned 19 duplicate PDFs & unused files |
| `9606490` / `7783730` | Complete `README.md` sync with `1,636`-paper archive, pure CSS stack, and live metrics |
| `54b63ad` | Mobile/tablet **`Home`** icon & label (keeping **`Departments`** on desktop), Web Analytics live |
| `173e6ba` | PWA offline support, `Recently opened`, `End-Sem countdown`, zero-flicker refresh & nav |
| `5827e47` | Exam countdown date bounds, English/Hinglish profanity filter, pruned dead CSS |
| `bd1eff6` / `30c75c7` | Native mobile pull-to-refresh, soft non-zoom fade transitions, tighter Home top spacing |
| `9c406c0` / `12994b6` / `dfb3655` | Multi-round audit hardening across `scrape_all.py`, `server.py`, `sw.js`, CSP, `.wrangler` untracking, branch-scoped tombstones |
| `4881493` / `e281ea2` | `SpotlightCard` scroll/effect rAF fix, `LetterGlitch` WebGL recovery & modal pause, single-Tab `Folder`, `inert` PDF dialog |
| `c2ff1ee` / `36d4bf5` / **`c75f80f`** *(Live)* | `llms.txt` (count-free) + ARD v0.91 manifests (`100` Agentic Browsing), explicit local `.well-known` allowlist |

---

## 13. Known Limitations & Future Roadmap

### Current Minor Limitations
- **`Nugget` display font license:** Personal-use license (`20.2 KB` `.ttf`); swap for an SIL OFL / licensed condensed font if ever commercialized.
- **Historical Drive PDF quirks:** Two 2022 Biology scans (`002302`, `003505`) print "Total Pages: 3" but contain 2 pages in source Drive; one 2019 PPS paper (`300112`) is formatted as a complete 2-up booklet spread (`[P4|P1]`, `[P3|P2]`).
- **Ad-blocker undercounting:** Client-side Web Analytics beacons may be skipped by aggressive ad-blockers (raw edge request counts remain visible under Cloudflare Pages **Metrics**).
- **Separate PDF/data backups:** `.gitignore` excludes `papers/` (`1.6G`) and `data/` (`948K`); maintain an off-device backup separately from GitHub.
- **Exam countdown short-token filter:** Short Hinglish tokens (`mc`/`bc`, etc.) remain blocked by design to prevent profanity in exam labels.

### Recommended Future Enhancements
1. **Expand End-Sem Coverage:** Continue adding newly released 2026+ End-Sem papers (especially `ELX` and Semester 8) via the local `/admin` studio.
2. **Custom Domain (Optional):** Attach a custom `.in` / `.com` domain to Cloudflare Pages if desired (free SSL + unlimited bandwidth included).
3. **Accessibility Check:** Run real-device VoiceOver/TalkBack and 200% zoom regression checks on each major UI revision.

---

*Prepared for **YMCA PYQ** — Built and maintained by **Pushkar Kataria** (B.Tech Robotics & AI, 3rd Year, 2028 Batch), J.C. Bose University of Science & Technology, YMCA, Faridabad.*
