# ExamShelf — YMCA PYQs

A fast, clean archive of **1,740 B.Tech End-Sem previous year question papers** for students of **J.C. Bose University of Science & Technology, YMCA (Faridabad)**.

**Live:** [ymca-pyq.pages.dev](https://ymca-pyq.pages.dev/) · **Mirror:** [examshelf.pages.dev](https://examshelf.pages.dev/)

![ExamShelf home screen in dark mode](docs/assets/examshelf-home-dark.png)

---

## Why I built this

Every semester, finding previous year papers takes more effort than it should — dead Drive links, forwarded PDFs with unhelpful names, and papers filed under the wrong semester. ExamShelf puts all 1,740 PDFs in one place across **5 departments, 13 branches, and Semesters 1–8**.

## What it does

- **Find a paper fast** — Search works naturally with queries like `dbms 2024`, `sem 3`, or course codes (`PCC-CS-501`), with highlighted matches and branch filters.
- **Read cleanly on phones and laptops** — Papers open directly inside the browser using PDF.js with smooth pinch-zoom and full support for scanned bilingual (English + Hindi) papers.
- **Works offline** — Install it to your home screen as a PWA; recently viewed papers stay readable even when campus Wi-Fi drops.
- **Simple browsing** — Organized by Department → Branch → Semester (1–8) → Subject → Year, plus local bookmarks, recently opened history, an optional End-Sem countdown (`.ics` export), and smooth dark/light mode.
- **Zero clutter** — Completely static, no backend, no login, no ads.

<table>
  <tr>
    <td><img src="docs/assets/examshelf-pdf-preview.png" alt="In-browser PDF preview" /></td>
    <td><img src="docs/assets/examshelf-home-light.png" alt="ExamShelf light mode" /></td>
  </tr>
</table>

## Branches covered

| Department | Branches |
| --- | --- |
| Mechanical Engineering | ME, Robotics & AI (RAI), ME (Hindi Medium) |
| Computer Engineering | CSE, IT |
| Electronics Engineering | ECE, ENC, IoT, ELX |
| Electrical Engineering | EE, EIC |
| Civil & Environmental | Civil (CVL), Environmental (ENV) |

*(First-year common syllabus papers are surfaced across all branches for Semesters 1–2.)*

## Tech stack

- **Frontend:** React 19, Vite 8, CSS, self-hosted variable fonts (including on-demand Devanagari)
- **PDF viewer:** PDF.js with pure-JS fallbacks for scanned CCITT/JBIG2/JPEG2000 PDFs and canvas memory caps for mobile Safari
- **Offline:** Service Worker PWA caching app shell, catalog JSON, and up to 25 recently viewed PDFs
- **Hosting & security:** Cloudflare Pages with strict CSP headers, `sitemap.xml` (`825` URLs), JSON-LD structured data, and clean SPA routing
- **Local tooling:** Pure stdlib Python (`server.py`, `scrape_all.py`) and an isolated local `/admin` studio for managing a self-hosted copy

## Run locally

> Note: `papers/` and `data/papers.json` are gitignored and not included in this repository.

```bash
# Build the frontend
cd ui
npm install
npm run build

# Run the local server (from repo root)
cd ..
python3 server.py --host 127.0.0.1 --port 8787
```

Set or change the local `/admin` passcode (minimum 12 characters):

```bash
python3 server.py --set-password "your-new-passcode"
```

Run the unit tests:

```bash
python3 -m unittest discover -s tests -v
```

## Project layout

```text
├── ui/
│   ├── src/              # React 19 app, styles, components, fonts
│   ├── public/           # sw.js, manifest, _headers, robots.txt, llms.txt
│   └── vite.config.js    # Build-time SW precache list + sitemap.xml generator
├── server.py             # Local stdlib Python server & /admin API
├── admin.html / admin.js # Local upload & catalog management studio
├── scrape_all.py         # DSpace scraper & subject/title normalizer
├── tests/                # Classifier, auth, and upload unit tests
└── docs/                 # Screenshots and historical report
```

## Disclaimer

ExamShelf is an **unofficial, independent, non-commercial** student project and is not affiliated with, endorsed by, or officially connected to **J.C. Bose University of Science & Technology, YMCA (Faridabad)**. Question papers are indexed solely for student study and will be removed promptly on request.

Made by **Pushkar Kataria** — Robotics & AI, 3rd Year (2028 Batch).
