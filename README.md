# ExamShelf — YMCA PYQs

A fast, static web archive of **1,740 B.Tech End-Sem previous year question papers** for **J.C. Bose University of Science & Technology, YMCA (Faridabad)**.

**Live:** [ymca-pyq.pages.dev](https://ymca-pyq.pages.dev/) · **Mirror:** [examshelf.pages.dev](https://examshelf.pages.dev/) · **AI Handoff Manual:** [AI_HANDOFF.md](./AI_HANDOFF.md)

![ExamShelf home screen in dark mode](docs/assets/examshelf-home-dark.png)

---

## Why I built this

Every semester, finding previous year papers takes more effort than it should — dead Drive links, random forwards, files named `scan_final.pdf` in the wrong folder. ExamShelf puts all 1,740 PDFs in one place across **5 departments, 13 branches, and Semesters 1–8**.

## Key features

- **Fast search** — Handles natural multi-word queries (`dbms 2024`, `sem 3`, course codes like `PCC-CS-501`) with highlighted matches and branch filters.
- **Clean mobile PDF reading** — Papers open directly inside the browser using PDF.js with smooth pinch-zoom, capped canvas memory for mobile Safari, and support for scanned bilingual (English + Hindi) papers.
- **Offline ready** — Installable PWA whose Service Worker keeps the app shell, catalog JSON, and up to 25 recently opened PDFs available when campus Wi-Fi drops.
- **Structured browsing** — Department → Branch → Semester (1–8) → Subject → Year, with local bookmarks, recently opened history, optional End-Sem countdown (`.ics` export), and smooth dark/light mode.
- **Zero backend** — Pure static hosting on Cloudflare Pages with strict CSP headers, no accounts, and no ads.

<table>
  <tr>
    <td><img src="docs/assets/examshelf-pdf-preview.png" alt="In-browser bilingual PDF preview" /></td>
    <td><img src="docs/assets/examshelf-home-light.png" alt="ExamShelf light mode" /></td>
  </tr>
</table>

---

## How it works

### 1. System architecture

Production has **no backend API or database** — everything runs client-side from static files on Cloudflare Pages. The Python tooling is used strictly offline on a local machine to collect, normalize, verify, and deploy updates.

```mermaid
flowchart LR
  subgraph Local["Local Tooling (offline)"]
    SC["scrape_all.py\nDSpace fetcher + normalizer"]
    AD["/admin Studio\nserver.py + admin.html"]
    DATA[("data/papers.json\n+ papers/*.pdf")]
    SC --> DATA
    AD --> DATA
  end

  subgraph Build["Vite 8 Build"]
    VI["vite.config.js\ninline CSS · SW precache · sitemap.xml"]
    DIST["ui/dist/\nstatic bundle + 825-URL sitemap"]
    VI --> DIST
  end

  subgraph Edge["Cloudflare Pages (CDN)"]
    CF1["ymca-pyq.pages.dev"]
    CF2["examshelf.pages.dev"]
  end

  subgraph Browser["Student Browser / PWA"]
    APP["React 19 SPA\nsearch · routing · bookmarks"]
    SW["Service Worker\nAPP_CACHE + PDF_CACHE"]
    PDF["PDF.js Viewer\nJS decoders + pinch-zoom"]
    LS[("localStorage\nbookmarks · recents · theme")]
    APP <--> SW
    APP --> PDF
    APP <--> LS
  end

  DATA --> VI
  DIST --> CF1
  DIST --> CF2
  CF1 --> SW
  CF2 --> SW
```

### 2. Offline-first caching & PDF preview flow

Separating `APP_CACHE` (versioned per deploy) from `PDF_CACHE` (persistent) means deploying a UI update never wipes a student's saved offline PDFs — and keeping the PDF.js runtime in `PDF_CACHE` lets already-opened papers keep rendering offline.

```mermaid
sequenceDiagram
  actor Student
  participant App as React 19 SPA
  participant PDF as PDF.js Viewer
  participant SW as Service Worker
  participant Net as Cloudflare Pages

  Student->>App: Opens site / searches "dbms 2024"
  App->>SW: GET /data/papers.json
  SW->>Net: Network-first fetch
  alt Online
    Net-->>SW: 200 OK (latest catalog)
    SW-->>App: Update APP_CACHE & return JSON
  else Offline
    SW-->>App: Serve cached papers.json
  end

  Student->>App: Clicks Preview on a paper
  App->>PDF: Lazy-loads PdfPreview + PDF.js worker
  App->>SW: GET /papers/.../paper.pdf
  SW->>Net: Network-first (no Range intercept)
  alt Online (200 OK)
    Net-->>SW: PDF bytes
    SW-->>App: Return stream immediately, cache in PDF_CACHE (LRU 25)
  else Offline
    SW-->>App: Serve from PDF_CACHE
  end
```

### 3. Data normalization & safeguard pipeline

`scrape_all.py` guards against partial downloads, OCR mistakes, and silent data loss before touching `data/papers.json`:

```mermaid
flowchart TD
  A["DSpace Repository"] --> B["Download to .tmp file\nverify %PDF- header"]
  B --> C["Atomic os.replace\nreuse existing path"]
  C --> D["Unicode & OCR cleanup\nconfusables · course code regex · subject rules"]
  D --> E["Merge with previous papers.json\nkeep manual overrides & admin uploads"]
  E --> F["Respect branch-scoped removed tombstones\ncarry forward failed fetches"]
  F --> G{"Total & per-branch\ncount >= 90%?"}
  G -->|No| H["Abort without overwriting"]
  G -->|Yes| I["Write data/papers.json\n+ regenerate sitemap.xml on build"]
```

---

## Branches covered

| Department | Branches |
| --- | --- |
| Mechanical Engineering | ME, Robotics & AI (RAI), ME (Hindi Medium) |
| Computer Engineering | CSE, IT |
| Electronics Engineering | ECE, ENC, IoT, ELX |
| Electrical Engineering | EE, EIC |
| Civil & Environmental | Civil (CVL), Environmental (ENV) |

*(First-year common syllabus papers are surfaced across all branches for Semesters 1–2.)*

---

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19, Vite 8, CSS, self-hosted variable fonts (incl. on-demand Devanagari) |
| PDF Engine | PDF.js with pure-JS CCITT/JBIG2/JPEG2000 decoders & 12 MP mobile canvas cap |
| Offline | Service Worker (`APP_CACHE` + LRU-25 `PDF_CACHE`), Web App Manifest |
| Hosting & Security | Cloudflare Pages, strict CSP (`sha256` inline theme init), `_headers`, SPA routing |
| Discovery / SEO | Build-time `sitemap.xml` (`825` URLs), dynamic per-route `canonical` & meta tags, JSON-LD `WebSite`, `robots.txt`, `llms.txt` |
| Local Tooling | Stdlib Python `server.py` (PBKDF2-SHA256 + HMAC tokens), `admin.html` studio, `scrape_all.py` |

---

## Project structure

```text
├── ui/
│   ├── src/
│   │   ├── App.jsx              # Routing, client-side search, state, layout
│   │   ├── index.css            # Design tokens, dark/light themes, responsive grid
│   │   ├── assets/fonts/        # Self-hosted Geist, JetBrains Mono, Nugget, Devanagari
│   │   └── components/          # PdfPreview, Folder, SpotlightCard, TextType, LetterGlitch, FlipCard, etc.
│   ├── public/                  # sw.js, manifest.webmanifest, _headers, robots.txt, llms.txt, icons
│   ├── index.html               # SEO meta, JSON-LD, noscript directory, theme-init script
│   └── vite.config.js           # CSS inlining, font preload, SW precache injector, sitemap.xml generator
├── server.py                    # Local stdlib Python server + authenticated /admin API
├── admin.html / admin.js        # Local upload, edit, delete & passcode management UI
├── scrape_all.py                # DSpace scraper, OCR cleaner & classifier
├── tests/test_audit_fixes.py    # Unit tests (classifier, carry-forward, auth, uploads, precache)
├── docs/                        # Current & historical screenshots and report
├── AI_HANDOFF.md                # Full 1,000+ line historical handoff manual for AI agents
└── README.md                    # Public overview & architecture docs (this file)
```

---

## Run locally

> `papers/`, `data/papers.json`, and `admin_config.json` are gitignored and stay local (never committed).

```bash
# 1. Build the frontend
cd ui
npm install
npm run build

# 2. Serve locally from repo root
cd ..
python3 server.py --host 127.0.0.1 --port 8787
```

Set or rotate the local `/admin` passcode (minimum 12 characters):

```bash
python3 server.py --set-password "your-new-passcode"
```

Run the unit tests:

```bash
python3 -m unittest discover -s tests -v
```

---

## Disclaimer

ExamShelf is an **unofficial, independent, non-commercial** student project and is not affiliated with, endorsed by, or officially connected to **J.C. Bose University of Science & Technology, YMCA (Faridabad)**. Question papers are indexed solely for student study and will be removed promptly on request.

Made by **Pushkar Kataria** — Robotics & AI, 3rd Year (2028 Batch).
