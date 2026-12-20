import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import LetterGlitch from './components/LetterGlitch.jsx';
import PillNav from './components/PillNav.jsx';
import FlipCard from './components/FlipCard.jsx';
import Folder from './components/Folder.jsx';
import SpotlightCard from './components/SpotlightCard.jsx';
import BorderGlow from './components/BorderGlow.jsx';
import SpecularButton from './components/SpecularButton.jsx';
import Counter from './components/Counter/Counter.jsx';

const GLITCH_COLORS_DARK = ['#4b5568', '#6cb4fe', '#93c5fd'];
const GLITCH_COLORS_LIGHT = ['#71717a', '#0055a4', '#3b82f6'];

const DEPARTMENTS = [
  {
    id: 'mechanical',
    title: 'Mechanical Engineering',
    description: 'ME, Robotics & AI, and Hindi Medium',
    ids: ['ME', 'RAI', 'ME-Hindi'],
    folderColor: '#4a7cc7',
  },
  {
    id: 'computing',
    title: 'Computer Engineering',
    description: 'CSE and Information Technology',
    ids: ['CSE', 'IT'],
    folderColor: '#3d8bff',
  },
  {
    id: 'electronics',
    title: 'Electronics Engineering',
    description: 'ECE, ENC, IoT, and Electronics',
    ids: ['ECE', 'ENC', 'IoT', 'ELX'],
    folderColor: '#2d9c8e',
  },
  {
    id: 'electrical',
    title: 'Electrical Engineering',
    description: 'EE and Instrumentation Control',
    ids: ['EE', 'EIC'],
    folderColor: '#5b6f8f',
  },
  {
    id: 'civil',
    title: 'Civil & Environmental',
    description: 'Civil and Environmental Engineering',
    ids: ['CVL', 'ENV'],
    folderColor: '#4f8c66',
  },
];

const ArrowIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
  </svg>
);

const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const CheckIcon = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="2.2 6.2 4.8 8.8 9.8 3.2" />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
  </svg>
);

const GridIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="7" height="7" x="3" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="14" rx="1.5" /><rect width="7" height="7" x="3" y="14" rx="1.5" />
  </svg>
);

const InfoIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
  </svg>
);

function encodePath(p) {
  return String(p || '').split('/').map(encodeURIComponent).join('/');
}

function normAlpha(s) {
  return String(s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/g, '');
}

function levenshtein(a, b, maxDist) {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  const curr = new Array(b.length + 1);
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function isRedundantTitle(title, subject) {
  const rawTitle = String(title || '').trim();
  const rawSubj = String(subject || '').trim();
  if (!rawTitle) return true;
  const a = normAlpha(rawTitle);
  const b = normAlpha(rawSubj);
  if (!a || a === b) return true;
  if (a.length < 8 || b.length < 8) return false;
  if (/\d/.test(rawTitle) !== /\d/.test(rawSubj)) return false;
  const tw = rawTitle.split(/\s+/).filter(Boolean);
  const sw = rawSubj.split(/\s+/).filter(Boolean);
  if (tw.length !== sw.length) return false;
  const roman = /^(i|ii|iii|iv|v|vi)$/;
  const la = tw[tw.length - 1].toLowerCase();
  const lb = sw[sw.length - 1].toLowerCase();
  if (roman.test(la) || roman.test(lb)) return la === lb;
  return levenshtein(a, b, 2) <= 2;
}

function uniqueCourseCodes(list) {
  const map = new Map();
  for (const p of list) {
    const code = String(p.courseCode || '').trim();
    if (!code) continue;
    const key = normAlpha(code);
    if (!key) continue;
    const ex = map.get(key);
    if (!ex || (code.includes('/') && !ex.includes('/'))) map.set(key, code);
  }
  return [...map.values()].slice(0, 2);
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function semLabel(s) { return s > 0 ? `Semester ${s}` : 'Misc'; }
function semShort(s) { return s > 0 ? `Sem ${s}` : 'Misc'; }
function getDept(id) { return DEPARTMENTS.find((d) => d.id === id) || null; }
function getDeptForBranch(bId) { return DEPARTMENTS.find((d) => d.ids.includes(bId)) || null; }
function yearSummary(list) {
  const yrs = [...new Set(list.map((p) => p.year).filter((y) => /^20\d{2}$/.test(y)))].sort();
  if (!yrs.length) return 'Year archive';
  if (yrs.length === 1) return `Year ${yrs[0]}`;
  return `${yrs[0]}–${yrs[yrs.length - 1]}`;
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return '';
  }
}

function parseRoute(pathname, hash) {
  const cleanHash = (hash || '').replace(/^#\/?/, '');
  const empty = { page: 'home', deptId: null, branchId: null, sem: null, inOther: false, viewAll: false, subject: null };
  if (!cleanHash) {
    if (pathname === '/about' || pathname === '/about/') return { ...empty, page: 'about' };
    return empty;
  }
  const parts = cleanHash.split('/').filter(Boolean);
  if (parts[0] === 'about') return { ...empty, page: 'about' };
  if (parts[0] === 'dept' && parts[1]) {
    const dId = safeDecode(parts[1]);
    return getDept(dId) ? { ...empty, deptId: dId } : empty;
  }
  if (parts[0] === 'branch' && parts[1]) {
    const bId = safeDecode(parts[1]);
    const dept = getDeptForBranch(bId);
    if (!dept || bId === 'Common') return empty;
    const next = { ...empty, deptId: dept.id, branchId: bId };
    if (parts[2] === 'sem' && parts[3] !== undefined) {
      const s = Number(parts[3]);
      if (Number.isInteger(s) && s >= 0 && s <= 8) {
        next.sem = s;
        if (parts[4] === 'other') {
          next.inOther = true;
          if (parts[5] === 'all') next.viewAll = true;
          else if (parts[5]) next.subject = safeDecode(parts[5]);
        } else if (parts[4] === 'all') next.viewAll = true;
        else if (parts[4]) next.subject = safeDecode(parts[4]);
      }
    }
    return next;
  }
  return empty;
}

function buildHash(r) {
  if (r.page === 'about') return '#/about';
  if (r.branchId) {
    let h = `#/branch/${encodeURIComponent(r.branchId)}`;
    if (r.sem !== null) {
      h += `/sem/${r.sem}`;
      if (r.inOther) {
        h += '/other';
        if (r.subject) h += `/${encodeURIComponent(r.subject)}`;
        else if (r.viewAll) h += '/all';
      } else if (r.subject) h += `/${encodeURIComponent(r.subject)}`;
      else if (r.viewAll) h += '/all';
    }
    return h;
  }
  if (r.deptId) return `#/dept/${encodeURIComponent(r.deptId)}`;
  return '#/';
}

const SUBJECT_ABBREV = {
  'machine learning': 'ML',
  'communication systems': 'CS',
  'digital signal processing': 'DSP',
  'probability & statistics': 'P&S',
  'probability and statistics': 'P&S',
  'cyber laws & security': 'CLS',
  'cyber laws and security': 'CLS',
  'cad / cam': 'CAD',
  'cad/cam': 'CAD',
  'web technology & information retrieval': 'WTIR',
  'web technology': 'WT',
  'data structures': 'DS',
  'data structures & algorithms': 'DSA',
  'operating systems': 'OS',
  'database management systems': 'DBMS',
  'computer networks': 'CN',
  'computer architecture & organization': 'CAO',
  'computer organization & architecture': 'COA',
  'artificial intelligence': 'AI',
  'internet of things': 'IoT',
  'object oriented programming': 'OOP',
  'software engineering': 'SE',
  'design & analysis of algorithms': 'DAA',
  'discrete structures': 'DS',
  'discrete mathematics': 'DM',
  'microprocessors & microcontrollers': 'MPMC',
  'microprocessor': 'MP',
  'analog electronics': 'AE',
  'digital electronics': 'DE',
  'signals & systems': 'S&S',
  'control systems': 'CTRL',
  'power systems': 'PS',
  'power electronics': 'PE',
  'electric machines': 'EM',
  'electrical machines': 'EM',
  'strength of materials': 'SOM',
  'fluid mechanics': 'FM',
  'heat transfer': 'HT',
  'thermodynamics': 'TD',
  'theory of machines': 'TOM',
  'manufacturing technology': 'MT',
  'engineering mathematics': 'Math',
  'engineering physics': 'Phy',
  'engineering chemistry': 'Chem',
  'environmental studies': 'EVS',
  'essence of indian traditional knowledge': 'EITK',
  'compiler design': 'CD',
  'theory of computation': 'TOC',
  'machine design': 'MD',
  'robotics': 'ROB',
  'embedded systems': 'ES',
};

function subjectAbbrev(name) {
  const raw = String(name || '').trim();
  if (!raw) return 'SUB';
  const low = raw.toLowerCase().replace(/\s+/g, ' ');
  if (SUBJECT_ABBREV[low]) return SUBJECT_ABBREV[low];
  const base = raw.replace(/\([^)]*\)/g, ' ').replace(/[()]/g, ' ').trim();
  const baseLow = base.toLowerCase().replace(/\s+/g, ' ');
  if (SUBJECT_ABBREV[baseLow]) return SUBJECT_ABBREV[baseLow];
  const stop = new Set(['of', 'and', '&', 'in', 'for', 'to', 'the', 'with', 'using', 'on', 'a', 'an', 'by', '-', '/']);
  const words = base.split(/[\s\-/&,:]+/).filter((w) => w && !stop.has(w.toLowerCase()));
  if (words.length === 0) return raw.slice(0, 4).toUpperCase();
  if (words.length === 1) return words[0].length <= 5 ? words[0] : words[0].slice(0, 4).toUpperCase();
  return words.slice(0, 4).map((w) => w[0].toUpperCase()).join('');
}

function triggerDownload(href, filename) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('ymca-pyq-theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  });
  const [data, setData] = useState({ branches: [], papers: [], loaded: false, error: null });
  const [cachedTotals] = useState(() => {
    try {
      const raw = localStorage.getItem('ymca-pyq-totals-v1');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname, window.location.hash));
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchAllBranches, setSearchAllBranches] = useState(false);
  const [searchLimit, setSearchLimit] = useState(90);
  const [branchFilters, setBranchFilters] = useState([]);
  const [showElectives, setShowElectives] = useState(false);
  const [modalPaper, setModalPaper] = useState(null);
  const [hoveredSem, setHoveredSem] = useState(null);
  const searchInputRef = useRef(null);
  const modalCloseRef = useRef(null);
  const folderHoverTimerRef = useRef(null);
  const folderAnchorRef = useRef({ x: 0, y: 0, sem: null });
  const pendingSearchFocusRef = useRef(false);
  const pendingScrollTopRef = useRef(false);
  const bgLayerRef = useRef(null);
  const bgDpr = useMemo(() => (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.25) : 1), []);
  const phoneBgDpr = useMemo(() => (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1), []);

  const isLight = theme === 'light';
  const accent = isLight ? '#0055a4' : '#6cb4fe';
  const spotColor = isLight ? 'rgba(0, 85, 164, 0.09)' : 'rgba(108, 180, 254, 0.20)';

  const [isCompact, setIsCompact] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches;
  });
  const [finePointer, setFinePointer] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqSmall = window.matchMedia('(max-width: 768px)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsCompact(mqSmall.matches || mqCoarse.matches);
      setFinePointer(mqFine.matches);
      setReducedMotion(mqReduce.matches);
    };
    sync();
    [mqSmall, mqCoarse, mqFine, mqReduce].forEach((m) => m.addEventListener && m.addEventListener('change', sync));
    return () => [mqSmall, mqCoarse, mqFine, mqReduce].forEach((m) => m.removeEventListener && m.removeEventListener('change', sync));
  }, []);

  const useDesktopFx = finePointer && !isCompact && !reducedMotion;
  const useInteractiveBg = !reducedMotion;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isLight ? '#ededef' : '#0c0e12');
    try { localStorage.setItem('ymca-pyq-theme', theme); } catch {}
  }, [theme, isLight]);

  useEffect(() => {
    fetch('/data/papers.json')
      .then((r) => r.json())
      .then((json) => {
        const branches = json.branches || [];
        const papers = json.papers || [];
        setData({ branches, papers, loaded: true, error: null });
        try {
          const byDept = {};
          const byBranch = {};
          for (const p of papers) byBranch[p.branchId] = (byBranch[p.branchId] || 0) + 1;
          for (const d of DEPARTMENTS) byDept[d.id] = d.ids.reduce((s, id) => s + (byBranch[id] || 0), 0);
          localStorage.setItem('ymca-pyq-totals-v1', JSON.stringify({ total: papers.length, byDept }));
        } catch {}
      })
      .catch(() => setData({ branches: [], papers: [], loaded: true, error: 'Could not load papers index' }));
  }, []);

  useEffect(() => {
    // Isolate background click pulses strictly to open background space (never folders/cards/buttons)
    const blockBgClick = (e) => {
      const t = e.target;
      if (t && typeof t.closest === 'function' && t.closest('.sem-item, .rb-spot-card, .navbar, .footer, .modal-dialog, .mobile-dock, button, a, input, select')) {
        e.stopPropagation();
      }
    };
    document.body.addEventListener('pointerdown', blockBgClick);
    return () => document.body.removeEventListener('pointerdown', blockBgClick);
  }, []);

  useEffect(() => {
    if (!useInteractiveBg || isCompact) {
      if (bgLayerRef.current) bgLayerRef.current.style.transform = 'translate3d(0, 0, 0)';
      return undefined;
    }
    let ticking = false;
    const applyDrift = () => {
      ticking = false;
      const el = bgLayerRef.current;
      if (!el) return;
      const y = window.scrollY || 0;
      const drift = -Math.min(140, Math.max(0, y * 0.14));
      el.style.transform = `translate3d(0, ${drift.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(applyDrift);
      }
    };
    applyDrift();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [useInteractiveBg, isCompact]);

  useEffect(() => {
    const onPop = () => {
      setRoute(parseRoute(window.location.pathname, window.location.hash));
      setBranchFilters([]);
      setShowElectives(false);
      setQuery('');
      setSearchOpen(false);
      setSearchAllBranches(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    clearTimeout(folderHoverTimerRef.current);
    folderAnchorRef.current = { x: 0, y: 0, sem: null };
    setHoveredSem(null);
    const onScroll = () => {
      clearTimeout(folderHoverTimerRef.current);
      folderAnchorRef.current = { x: 0, y: 0, sem: null };
      setHoveredSem(null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(folderHoverTimerRef.current);
      window.removeEventListener('scroll', onScroll);
    };
  }, [route.page, route.deptId, route.branchId, route.sem]);

  useEffect(() => {
    document.body.classList.toggle('modal-open', Boolean(modalPaper));
    if (modalPaper && modalCloseRef.current) modalCloseRef.current.focus();
  }, [modalPaper]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (modalPaper) setModalPaper(null);
        else if (searchOpen && !query.trim()) setSearchOpen(false);
      } else if (e.key === '/' && !modalPaper) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          setRoute((r) => (r.page === 'about' ? parseRoute('/', '#/') : r));
          setSearchOpen(true);
          setTimeout(() => searchInputRef.current?.focus(), 60);
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalPaper, searchOpen, query]);

  const indexes = useMemo(() => {
    const branchMap = new Map(data.branches.map((b) => [b.id, b]));
    const papersByBranch = new Map();
    const papersByKey = new Map();
    for (const p of data.papers) {
      if (!papersByBranch.has(p.branchId)) papersByBranch.set(p.branchId, []);
      papersByBranch.get(p.branchId).push(p);
      if (p.canonicalKey) {
        if (!papersByKey.has(p.canonicalKey)) papersByKey.set(p.canonicalKey, []);
        papersByKey.get(p.canonicalKey).push(p);
      }
    }
    return { branchMap, papersByBranch, papersByKey };
  }, [data]);

  const branchPapers = useCallback((bId) => indexes.papersByBranch.get(bId) || [], [indexes]);

  const branchSemesters = useCallback((bId) => {
    const sems = new Set(branchPapers(bId).map((p) => p.semester));
    if (bId !== 'Common') sems.add(1);
    return [...sems].sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
  }, [branchPapers]);

  const getOtherPapers = useCallback((bId, sem) => {
    const own = branchPapers(bId).filter((p) => p.semester === sem);
    const keyToSubj = new Map();
    for (const p of own) {
      if (p.canonicalKey && !keyToSubj.has(p.canonicalKey)) keyToSubj.set(p.canonicalKey, p.subject);
    }
    const includeCommon = bId !== 'Common' && (sem === 1 || sem === 2);
    if (!keyToSubj.size && !includeCommon) return [];
    const candidates = [];
    for (const key of keyToSubj.keys()) candidates.push(...(indexes.papersByKey.get(key) || []));
    if (includeCommon) {
      for (const p of branchPapers('Common')) {
        if (p.semester === sem) candidates.push(p);
      }
    }
    const seen = new Set();
    const out = [];
    for (const p of candidates) {
      if (p.branchId === bId) continue;
      const k = `${p.branchId}|${p.canonicalKey || p.subject}|${p.year}|${p.filename}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ ...p, mappedSubject: (p.canonicalKey && keyToSubj.get(p.canonicalKey)) || p.subject });
    }
    return out;
  }, [branchPapers, indexes]);

  const routePageKey = useCallback((r) => `${r.page}|${r.deptId || ''}|${r.branchId || ''}|${r.sem ?? ''}|${r.subject || ''}`, []);

  const navigate = useCallback((nextRoute, opts = {}) => {
    const switchingPage = routePageKey(nextRoute) !== routePageKey(route);
    setRoute(nextRoute);
    setBranchFilters([]);
    setShowElectives(false);
    if (!opts.keepSearch) {
      setQuery('');
      setSearchOpen(Boolean(opts.openSearch));
      setSearchAllBranches(false);
    }
    const h = buildHash(nextRoute);
    if (window.location.hash !== h || window.location.pathname !== '/') {
      window.history.pushState(null, '', `/${h}`);
    }
    if (opts.scrollTop !== false && window.scrollY > 4) {
      if (switchingPage && !reducedMotion) {
        pendingScrollTopRef.current = true;
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [route, routePageKey, reducedMotion]);

  const goHome = useCallback(() => navigate({ page: 'home', deptId: null, branchId: null, sem: null, inOther: false, viewAll: false, subject: null }), [navigate]);
  const openAbout = useCallback(() => navigate({ page: 'about', deptId: null, branchId: null, sem: null, inOther: false, viewAll: false, subject: null }), [navigate]);
  const openSearch = useCallback(() => {
    if (route.page === 'about') {
      pendingSearchFocusRef.current = true;
      navigate({ page: 'home', deptId: null, branchId: null, sem: null, inOther: false, viewAll: false, subject: null }, { openSearch: true });
      return;
    }
    setSearchOpen(true);
    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => searchInputRef.current?.focus(), 60);
  }, [route.page, navigate]);

  const goUpOneLevel = useCallback(() => {
    if (route.page === 'about') { goHome(); return; }
    if (query.trim()) { setQuery(''); setSearchOpen(false); setBranchFilters([]); return; }
    if (route.branchId) {
      if (route.subject || route.inOther || route.viewAll) navigate({ ...route, inOther: false, viewAll: false, subject: null });
      else if (route.sem !== null) navigate({ ...route, sem: null, inOther: false, viewAll: false, subject: null });
      else if (route.deptId) navigate({ page: 'home', deptId: route.deptId, branchId: null, sem: null, inOther: false, viewAll: false, subject: null });
      else goHome();
      return;
    }
    if (route.deptId) goHome();
  }, [route, query, navigate, goHome]);

  const hasQuery = Boolean(query.trim()) && route.page !== 'about';
  const isAbout = route.page === 'about';
  const activeDept = !isAbout && route.deptId ? getDept(route.deptId) : null;
  const activeBranch = !isAbout && route.branchId ? indexes.branchMap.get(route.branchId) : null;
  const isHome = !isAbout && !activeDept && !activeBranch && !hasQuery;
  const isWide = hasQuery || Boolean(activeBranch && (route.subject || route.inOther || route.viewAll));
  const navActiveHref = isAbout ? '#/about' : (hasQuery || searchOpen) ? '#search' : '#/';

  const pillItems = useMemo(() => [
    { label: 'Departments', href: '#/' },
    { label: 'Search', href: '#search' },
    { label: 'About', href: '#/about' },
  ], []);

  const handleNavClick = useCallback((item, _idx, e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (item.href === '#/about') openAbout();
    else if (item.href === '#search') openSearch();
    else goHome();
  }, [openAbout, openSearch, goHome]);

  const toggleBranchFilter = (b) => {
    if (b === 'all') setBranchFilters([]);
    else setBranchFilters((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const renderCardFrame = (key, children, intensity = 0.14, size = 240, borderGlow = 0.55) => {
    if (!useDesktopFx) {
      return <div key={key} className="rb-spot-card">{children}</div>;
    }
    return (
      <SpotlightCard key={key} className="rb-spot-card" spotlightColor={spotColor} intensity={intensity} spotlightSize={size} borderGlow={borderGlow} proximity={0} theme={theme} flare={false}>
        {children}
      </SpotlightCard>
    );
  };

  const renderGlowCard = (key, children) => {
    if (!useDesktopFx) {
      return <div key={key} className="rb-glow-card-fallback">{children}</div>;
    }
    return (
      <BorderGlow
        key={key}
        className="rb-glow-card"
        edgeSensitivity={45}
        glowColor={isLight ? '209 100% 32%' : '210 99% 71%'}
        backgroundColor={isLight ? '#ffffff' : '#14171f'}
        borderRadius={16}
        glowRadius={22}
        glowIntensity={isLight ? 0.14 : 0.28}
        coneSpread={20}
        animated={false}
        colors={isLight ? ['#0055a4', '#0b66c3', '#0055a4'] : ['#6cb4fe', '#478ff8', '#6cb4fe']}
        fillOpacity={isLight ? 0.03 : 0.07}
      >
        {children}
      </BorderGlow>
    );
  };

  const renderPaperCards = (list) => (
    <div className="papers-grid">
      {list.map((p) => {
        const href = encodePath(p.path);
        const isOwn = activeBranch && p.branchId === activeBranch.id;
        const subText = isRedundantTitle(p.title, p.subject) ? '' : p.title;
        const showCode = Boolean(p.courseCode) && !subText.toUpperCase().includes(p.courseCode.toUpperCase());
        return renderCardFrame(
          p.id,
          <div className="paper-inner">
            <div>
              <div className="paper-top">
                <span className={`paper-branch ${isOwn ? 'is-own' : ''}`} translate="no">{p.branchId}</span>
                <span>{semShort(p.semester)} · {p.year}</span>
              </div>
              <div className="paper-title">{p.subject}</div>
              {subText ? <div className="paper-subline">{subText}</div> : null}
              {showCode ? <div className="paper-code" translate="no">{p.courseCode}</div> : null}
            </div>
            <div>
              <div className="file-meta">
                <span className="file-name" title={p.filename}>{p.filename}</span>
                <span className="file-size">{formatBytes(p.sizeBytes)}</span>
              </div>
              <div className="paper-actions">
                <button className="btn-secondary" type="button" onClick={() => setModalPaper(p)}>Preview</button>
                <a className={useDesktopFx ? 'btn-download-desktop' : 'btn-download-mobile'} href={href} download={p.filename}>Download</a>
              </div>
            </div>
          </div>,
          0.14,
          240,
          0.55
        );
      })}
    </div>
  );

  const renderFilterPills = (rawList) => {
    const branches = [...new Set(rawList.map((p) => p.branchId))].sort();
    if (branches.length <= 1) return { items: rawList, node: null };
    const avail = new Set(branches);
    const active = branchFilters.filter((b) => avail.has(b));
    const isAll = active.length === 0;
    const filtered = isAll ? rawList : rawList.filter((p) => active.includes(p.branchId));
    return {
      items: filtered,
      node: (
        <div className="branch-pills" role="group" aria-label="Filter by branch">
          <button type="button" className={`branch-pill ${isAll ? 'active' : ''}`} aria-pressed={isAll} onClick={() => toggleBranchFilter('all')}>All</button>
          {branches.map((b) => {
            const on = active.includes(b);
            return (
              <button key={b} type="button" className={`branch-pill ${on ? 'active' : ''}`} aria-pressed={on} onClick={() => toggleBranchFilter(b)}>
                <span className="check-box" aria-hidden="true">{on ? <CheckIcon /> : null}</span>
                <span>{b}</span>
              </button>
            );
          })}
        </div>
      ),
    };
  };

  let headerTitle = 'B.Tech Question Papers';
  let headerSub = 'Previous year papers across 5 departments';
  if (hasQuery) {
    headerTitle = 'Search Archive';
    headerSub = activeBranch && !searchAllBranches
      ? `Showing matches in ${activeBranch.name}`
      : activeDept && !searchAllBranches
      ? `Showing matches in ${activeDept.title}`
      : 'Showing matches across all B.Tech departments';
  } else if (activeBranch) {
    if (route.sem === null) {
      const sems = branchSemesters(activeBranch.id);
      headerTitle = activeBranch.name;
      headerSub = `${sems.length} semester folder${sems.length === 1 ? '' : 's'}`;
    } else if (route.subject) {
      headerTitle = route.subject;
      headerSub = route.inOther ? `Other branches · Same syllabus (${semLabel(route.sem)})` : `${activeBranch.name} · ${semLabel(route.sem)}`;
    } else if (route.inOther && !route.viewAll) {
      headerTitle = 'Common & Other Branch Papers';
      headerSub = `${activeBranch.name} · ${semLabel(route.sem)}`;
    } else if (route.viewAll) {
      headerTitle = route.inOther ? `All Shared Papers · ${semShort(route.sem)}` : `All ${activeBranch.id} Papers · ${semShort(route.sem)}`;
      headerSub = `${activeBranch.name} · ${semLabel(route.sem)}`;
    } else {
      headerTitle = activeBranch.name;
      const cnt = branchPapers(activeBranch.id).filter((p) => p.semester === route.sem).length;
      headerSub = cnt > 0
        ? `${semLabel(route.sem)} · ${cnt} branch paper${cnt === 1 ? '' : 's'}`
        : `${semLabel(route.sem)} · ${getOtherPapers(activeBranch.id, route.sem).length} shared first-year papers`;
    }
  } else if (activeDept) {
    headerTitle = activeDept.title;
    headerSub = 'Choose a branch';
  }

  let bodyContent = null;
  if (data.error) {
    bodyContent = <div className="empty-box">{data.error}</div>;
  } else if (isAbout) {
    bodyContent = (
      <div className="about-wrap">
        <button type="button" className="back-btn" onClick={goHome}><BackIcon /><span>Back to departments</span></button>
        <article className="about-shell">
          <div className="about-eyebrow">
            <span className="brand-seal is-sm"><img src="/assets/jcbust-logo.png" alt="J.C. Bose University of Science and Technology, YMCA logo" width="18" height="18" /></span>
            <span>J.C. Bose University of Science &amp; Technology, YMCA</span>
          </div>
          <h1 className="about-title">Independent archive for YMCA B.Tech papers</h1>
          <p className="about-para">
            Previous year B.Tech question papers for J.C. Bose University of Science &amp; Technology, YMCA, hosted separately so they stay available when the college repository goes down. Browse by department, branch, semester folder, and subject, or pull matching papers from other branches under the same syllabus. Every PDF previews and downloads directly with no sign-in.
          </p>
          <div className="about-facts">
            <div><strong>13</strong><span>B.Tech branches</span></div>
            <div><strong>Sem 1–8</strong><span>Folder layout</span></div>
            <div><strong>{data.papers.length ? data.papers.length.toLocaleString() : '1,586'}</strong><span>Hosted PDFs</span></div>
          </div>
          <div className="about-signoff">
            <span className="about-credit">Made by <strong>Pushkar Kataria</strong></span>
            <span className="crumb-mono" translate="no">JCBOSEUST · Faridabad</span>
          </div>
        </article>
      </div>
    );
  } else if (hasQuery) {
    const q = query.trim().toLowerCase();
    const deptIds = activeDept ? new Set(activeDept.ids) : null;
    let pool = data.papers;
    if (!searchAllBranches) {
      if (activeBranch) pool = branchPapers(activeBranch.id);
      else if (deptIds) pool = data.papers.filter((p) => deptIds.has(p.branchId));
    }
    const matched = pool.filter((p) => {
      const b = indexes.branchMap.get(p.branchId);
      const hay = `${p.subject} ${p.title} ${p.courseCode} ${p.branchId} ${b ? b.name : ''} ${p.year} ${p.filename} sem ${p.semester}`.toLowerCase();
      return hay.includes(q);
    }).sort((a, b) => {
      const score = (p) => {
        const sl = (p.subject || '').toLowerCase();
        if (sl === q) return 0;
        if (sl.startsWith(q)) return 1;
        if (sl.includes(q)) return 2;
        if ((p.courseCode || '').toLowerCase().includes(q)) return 3;
        return 4;
      };
      return score(a) - score(b) || b.year.localeCompare(a.year);
    });
    const { items, node } = renderFilterPills(matched);
    const visible = items.slice(0, searchLimit);
    bodyContent = (
      <>
        <div className="toolbar">
          <div className="toolbar-left">
            <button type="button" className="back-btn" onClick={() => { setQuery(''); setSearchOpen(false); setBranchFilters([]); }}><BackIcon /><span>Back</span></button>
            {node}
          </div>
          <span className="crumb-mono">{items.length} match{items.length === 1 ? '' : 'es'}</span>
        </div>
        {items.length === 0 ? (
          <div className="empty-box">No papers matched &ldquo;{query.trim()}&rdquo;</div>
        ) : (
          <>
            {renderPaperCards(visible)}
            {items.length > visible.length ? (
              <div style={{ marginTop: 20, textAlign: 'center' }}>
                <button type="button" className="btn-secondary" onClick={() => setSearchLimit((n) => n + 90)}>
                  Show more ({items.length - visible.length} remaining)
                </button>
              </div>
            ) : null}
          </>
        )}
      </>
    );
  } else if (activeBranch) {
    const sems = branchSemesters(activeBranch.id);
    if (route.sem === null) {
      const dept = getDeptForBranch(activeBranch.id);
      const folderTint = dept ? dept.folderColor : '#3d8bff';
      bodyContent = (
        <div className="sem-grid">
          {sems.map((s) => {
            const ownSem = branchPapers(activeBranch.id).filter((p) => p.semester === s);
            const otherSem = getOtherPapers(activeBranch.id, s);
            const srcList = ownSem.length ? ownSem : otherSem;
            const subjCounts = new Map();
            for (const p of srcList) {
              const nm = p.mappedSubject || p.subject;
              subjCounts.set(nm, (subjCounts.get(nm) || 0) + 1);
            }
            const subjNames = [...subjCounts.keys()].sort((a, b) => subjCounts.get(b) - subjCounts.get(a) || a.localeCompare(b));
            const docItems = subjNames.slice(0, 3).map((title) => ({
              title: subjectAbbrev(title),
              description: title.length > 22 ? `${title.slice(0, 20)}…` : title,
            }));
            const openSem = () => navigate({ ...route, sem: s, inOther: false, viewAll: false, subject: null });
            const scheduleFolderDwell = (e) => {
              if (!useDesktopFx || e.pointerType === 'touch') return;
              clearTimeout(folderHoverTimerRef.current);
              folderAnchorRef.current = { x: e.clientX, y: e.clientY, sem: s };
              folderHoverTimerRef.current = setTimeout(() => {
                setHoveredSem(s);
              }, 170);
            };
            const handleFolderMove = (e) => {
              if (!useDesktopFx || e.pointerType === 'touch') return;
              if (hoveredSem === s) return;
              const anchor = folderAnchorRef.current;
              if (anchor.sem !== s || Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) >= 6) {
                scheduleFolderDwell(e);
              }
            };
            const handleFolderLeave = () => {
              clearTimeout(folderHoverTimerRef.current);
              if (folderAnchorRef.current.sem === s) folderAnchorRef.current = { x: 0, y: 0, sem: null };
              setHoveredSem((prev) => (prev === s ? null : prev));
            };
            return (
              <div
                key={s}
                className="sem-item"
                role="button"
                tabIndex={0}
                onPointerEnter={scheduleFolderDwell}
                onPointerMove={handleFolderMove}
                onPointerLeave={handleFolderLeave}
                onClick={openSem}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSem(); } }}
              >
                <div className="sem-folder-wrap">
                  <Folder
                    items={docItems}
                    label={s > 0 ? `S${s}` : 'MISC'}
                    mode="flap"
                    variant="matte"
                    color={folderTint}
                    paperColor={isLight ? '#ffffff' : '#f4f6fa'}
                    tabPosition="left"
                    size={isCompact ? 0.56 : 0.78}
                    open={useDesktopFx && hoveredSem === s}
                    openOn="click"
                    draggable={false}
                    zoomOnClick={false}
                    peek={false}
                    intro={false}
                    tilt={0}
                    bounce={0}
                    closeOnOutsideClick={false}
                    theme={theme}
                    onItemClick={openSem}
                  />
                </div>
                <div className="sem-meta-block">
                  <div className="sem-title">{semLabel(s)}</div>
                  <div className="sem-sub">
                    {ownSem.length > 0
                      ? `${subjNames.length} subject${subjNames.length === 1 ? '' : 's'} · ${ownSem.length} paper${ownSem.length === 1 ? '' : 's'}`
                      : `${subjNames.length} shared subject${subjNames.length === 1 ? '' : 's'} · ${otherSem.length} paper${otherSem.length === 1 ? '' : 's'}`}
                  </div>
                  {otherSem.length > 0 && ownSem.length > 0 ? (
                    <div className="sem-foot">+{otherSem.length} shared branch papers</div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      );
    } else {
      const own = branchPapers(activeBranch.id).filter((p) => p.semester === route.sem);
      const other = getOtherPapers(activeBranch.id, route.sem);
      const coreBySubj = new Map();
      for (const p of own) {
        if (!coreBySubj.has(p.subject)) coreBySubj.set(p.subject, []);
        coreBySubj.get(p.subject).push(p);
      }
      const coreSubjects = [...coreBySubj.keys()].sort((a, b) => a.localeCompare(b));
      const otherBySubj = new Map();
      for (const p of other) {
        const sub = p.mappedSubject || p.subject;
        if (!otherBySubj.has(sub)) otherBySubj.set(sub, []);
        otherBySubj.get(sub).push(p);
      }
      const otherSubjects = [...otherBySubj.keys()].sort((a, b) => a.localeCompare(b));

      if (!route.subject && !route.viewAll && !route.inOther) {
        const coreKeys = new Set(own.map((p) => p.canonicalKey).filter(Boolean));
        const extraFirstYear = route.sem <= 2
          ? otherSubjects.filter((s) => {
              const sm = otherBySubj.get(s)[0];
              return !coreBySubj.has(s) && !(sm && sm.canonicalKey && coreKeys.has(sm.canonicalKey));
            })
          : [];
        const officialCore = coreSubjects.filter((s) => coreBySubj.get(s).some((p) => p.tier !== 'elective'));
        const electives = coreSubjects.filter((s) => !coreBySubj.get(s).some((p) => p.tier !== 'elective'));
        const splitElectives = officialCore.length > 0 && electives.length > 0 && coreSubjects.length > 8;
        const primary = splitElectives ? officialCore : coreSubjects;

        const renderSubjCard = (subj, list, scope) => {
          const codes = uniqueCourseCodes(list);
          const srcs = [...new Set(list.map((p) => p.branchId))].sort();
          const topLabel = scope === 'other'
            ? srcs.join(' · ')
            : codes.length ? codes[0] : activeBranch.id;
          const metaLine = scope === 'other'
            ? `Shared · ${yearSummary(list)}`
            : codes.length > 1 ? `${codes.slice(1).join(', ')} · ${yearSummary(list)}` : yearSummary(list);
          const cardInner = (
            <button type="button" className="subject-tile" onClick={() => navigate({ ...route, inOther: scope === 'other', viewAll: false, subject: subj })}>
              <div className="subject-tile-top">
                <span className={`subject-code ${scope === 'other' ? 'is-shared' : ''}`} translate="no">{topLabel}</span>
                <span className="subject-count">{list.length} paper{list.length === 1 ? '' : 's'}</span>
              </div>
              <div className="subject-tile-title">{subj}</div>
              <div className="subject-tile-foot">
                <span className="subject-tile-meta">{metaLine}</span>
                <span className="arrow-icon"><ArrowIcon /></span>
              </div>
            </button>
          );
          return renderCardFrame(`${scope}-${subj}`, cardInner, 0.08, 220, 0.34);
        };

        bodyContent = (
          <div className="sections-stack">
            {coreSubjects.length > 0 ? (
              <section className="subject-group">
                <div className="section-head">
                  <div className="section-heading">
                    <h2 className="section-title">{activeBranch.id} subjects</h2>
                    <span className="section-meta">{primary.length} {splitElectives ? 'core' : primary.length === 1 ? 'subject' : 'subjects'}</span>
                  </div>
                  <button type="button" className="section-link" onClick={() => navigate({ ...route, inOther: false, viewAll: true, subject: null })}>
                    <span>View all ({own.length})</span> <ArrowIcon />
                  </button>
                </div>
                <div className="subject-grid">{primary.map((s) => renderSubjCard(s, coreBySubj.get(s), 'core'))}</div>
                {splitElectives ? (
                  <>
                    <button type="button" className="electives-toggle" aria-expanded={showElectives} onClick={() => setShowElectives((v) => !v)}>
                      <span>Electives and legacy ({electives.length})</span>
                      <span className="electives-action">{showElectives ? 'Hide' : 'Show'}</span>
                    </button>
                    {showElectives ? <div className="subject-grid" style={{ marginTop: 16 }}>{electives.map((s) => renderSubjCard(s, coreBySubj.get(s), 'core'))}</div> : null}
                  </>
                ) : null}
              </section>
            ) : (
              <div className="empty-box">No {activeBranch.id} {semShort(route.sem)} papers yet — shared subjects below</div>
            )}
            {extraFirstYear.length > 0 ? (
              <section className="subject-group">
                <div className="section-head">
                  <div className="section-heading">
                    <h2 className="section-title is-shared">Shared {semShort(route.sem)} subjects</h2>
                    <span className="section-meta">{extraFirstYear.length}</span>
                  </div>
                </div>
                <div className="subject-grid">{extraFirstYear.map((s) => renderSubjCard(s, otherBySubj.get(s), 'other'))}</div>
              </section>
            ) : null}
          </div>
        );
      } else {
        const rawList = route.inOther
          ? (route.subject ? [...(otherBySubj.get(route.subject) || [])] : [...other]).sort((a, b) => b.year.localeCompare(a.year))
          : (route.subject ? [...(coreBySubj.get(route.subject) || [])] : [...own]).sort((a, b) => a.subject.localeCompare(b.subject) || b.year.localeCompare(a.year));
        const { items, node } = route.inOther ? renderFilterPills(rawList) : { items: rawList, node: null };
        const ownCount = route.subject ? (coreBySubj.get(route.subject) || []).length : own.length;
        const otherCount = route.subject ? (otherBySubj.get(route.subject) || []).length : other.length;
        const activeSubjs = route.inOther ? otherSubjects : coreSubjects;
        const activeMap = route.inOther ? otherBySubj : coreBySubj;

        bodyContent = (
          <>
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="scope-switch" role="group" aria-label="Paper source">
                  {ownCount > 0 || !route.subject ? (
                    <button type="button" className={`scope-btn ${!route.inOther ? 'active' : ''}`} onClick={() => navigate({ ...route, inOther: false, viewAll: !route.subject })}>
                      <span>{route.subject ? 'Branch Papers' : activeBranch.id}</span>
                      <span className="scope-count">{ownCount}</span>
                    </button>
                  ) : null}
                  {otherCount > 0 ? (
                    <button type="button" className={`scope-btn ${route.inOther ? 'active' : ''}`} onClick={() => navigate({ ...route, inOther: true, viewAll: !route.subject })}>
                      <span>Other Branches</span>
                      <span className="scope-count">{otherCount}</span>
                    </button>
                  ) : null}
                </div>
                {node}
              </div>
              <span className="crumb-mono">{items.length} paper{items.length === 1 ? '' : 's'}</span>
            </div>
            {!route.subject && activeSubjs.length > 1 ? (
              <div className="subject-pills">
                <button type="button" className="subj-pill active" onClick={() => navigate({ ...route, subject: null, viewAll: true })}>All</button>
                {activeSubjs.map((s) => (
                  <button key={s} type="button" className="subj-pill" onClick={() => navigate({ ...route, subject: s, viewAll: false })}>
                    <span>{s}</span>
                    <span className="crumb-mono">{activeMap.get(s).length}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {items.length ? renderPaperCards(items) : <div className="empty-box">No papers match this filter</div>}
          </>
        );
      }
    }
  } else if (!data.loaded && (activeDept || activeBranch || hasQuery)) {
    bodyContent = (
      <div className="loading-grid" aria-busy="true" aria-label="Loading archive">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="loading-tile" />)}
      </div>
    );
  } else if (activeDept) {
    const branches = activeDept.ids.map((id) => indexes.branchMap.get(id)).filter(Boolean);
    bodyContent = (
      <div className="branches-grid" data-count={branches.length}>
        {branches.map((b) => {
          const list = branchPapers(b.id);
          const sems = branchSemesters(b.id).filter((s) => s > 0);
          const range = sems.length ? `Sem ${sems[0]}–${sems[sems.length - 1]}` : 'General';
          return renderGlowCard(
            b.id,
            <button type="button" className="bento-btn" onClick={() => navigate({ page: 'home', deptId: activeDept.id, branchId: b.id, sem: null, inOther: false, viewAll: false, subject: null })}>
              <div className="bento-top">
                <span className="chip is-accent" translate="no">{b.shortCode}</span>
                <span className="bento-mono">{range}</span>
              </div>
              <div>
                <div className="bento-title">{b.name}</div>
                <div className="bento-sub">{b.description}</div>
              </div>
              <div className="bento-foot">
                <span className="bento-mono">{list.length} paper{list.length === 1 ? '' : 's'}</span>
                <span className="arrow-icon"><ArrowIcon /></span>
              </div>
            </button>
          );
        })}
      </div>
    );
  } else {
    bodyContent = (
      <div className="bento-grid">
        {DEPARTMENTS.map((dept) => {
          const branchIds = dept.ids;
          const liveTotal = data.loaded
            ? branchIds.reduce((sum, id) => sum + branchPapers(id).length, 0)
            : cachedTotals?.byDept?.[dept.id];
          return (
            <div key={dept.id} className="bento-slot">
              {renderGlowCard(
                dept.id,
                <button type="button" className="bento-btn" onClick={() => navigate({ page: 'home', deptId: dept.id, branchId: null, sem: null, inOther: false, viewAll: false, subject: null })}>
                  <div className="bento-top">
                    <span className="bento-mono">{branchIds.length} branch{branchIds.length === 1 ? '' : 'es'}</span>
                    <span className="bento-mono">{typeof liveTotal === 'number' ? `${liveTotal} papers` : '—'}</span>
                  </div>
                  <div>
                    <div className="bento-title">{dept.title}</div>
                    <div className="bento-sub">{dept.description}</div>
                  </div>
                  <div className="bento-foot">
                    <div className="bento-chips">
                      {branchIds.map((id) => <span key={id} className="chip" translate="no">{id}</span>)}
                    </div>
                    <span className="arrow-icon"><ArrowIcon /></span>
                  </div>
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const pageKey = routePageKey(route);
  const bodyKey = `${route.inOther ? 1 : 0}|${route.viewAll ? 1 : 0}|${hasQuery ? 'q' : 'b'}`;

  useEffect(() => {
    if (!isAbout && pendingSearchFocusRef.current) {
      let innerRaf = 0;
      const timer = setTimeout(() => {
        innerRaf = requestAnimationFrame(() => {
          if (pendingSearchFocusRef.current && searchInputRef.current) {
            pendingSearchFocusRef.current = false;
            searchInputRef.current.focus();
          }
        });
      }, reducedMotion ? 16 : 300);
      return () => {
        clearTimeout(timer);
        if (innerRaf) cancelAnimationFrame(innerRaf);
      };
    }
    return undefined;
  }, [isAbout, pageKey, reducedMotion]);

  const pageHeaderNode = !isAbout ? (
    <section className="page-header">
                {!isHome && !hasQuery ? (
                  <div className="crumb-row">
                    <div className="crumb-left">
                      <button type="button" className="back-btn" onClick={goUpOneLevel}><BackIcon /><span>Back</span></button>
                      <div className="crumb-trail">
                        <button type="button" className="crumb-link" onClick={goHome}>Departments</button>
                        {activeDept ? (
                          <>
                            <span className="crumb-sep">/</span>
                            {activeBranch ? (
                              <button type="button" className="crumb-link" onClick={() => navigate({ page: 'home', deptId: activeDept.id, branchId: null, sem: null, inOther: false, viewAll: false, subject: null })}>{activeDept.title}</button>
                            ) : <span className="crumb-mono">{activeDept.title}</span>}
                          </>
                        ) : null}
                        {activeBranch ? (
                          <>
                            <span className="crumb-sep">/</span>
                            {route.sem !== null ? (
                              <button type="button" className="crumb-link" onClick={() => navigate({ ...route, sem: null, inOther: false, viewAll: false, subject: null })}>{activeBranch.shortCode}</button>
                            ) : <span className="crumb-mono">{activeBranch.shortCode}</span>}
                          </>
                        ) : null}
                        {activeBranch && route.sem !== null ? (
                          <>
                            <span className="crumb-sep">/</span>
                            <button type="button" className="crumb-link" onClick={() => navigate({ ...route, inOther: false, viewAll: false, subject: null })}>{semShort(route.sem)}</button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="masthead-row">
                  <div>
                    {isHome ? <div className="masthead-eyebrow">J.C. Bose University of Science &amp; Technology, YMCA</div> : null}
                    <h1 className="masthead-title">{headerTitle}</h1>
                    <p className="masthead-sub">{headerSub}</p>
                  </div>
                  {isHome ? (
                    (() => {
                      const paperTotal = data.loaded ? data.papers.length : (cachedTotals?.total || 0);
                      const statsInner = (
                        <div className="masthead-stats" aria-label="Archive summary">
                          <div className="masthead-stat">
                            <strong>{DEPARTMENTS.length}</strong>
                            <span>depts</span>
                          </div>
                          <span className="stat-divider" aria-hidden="true" />
                          <div className="masthead-stat">
                            <strong>13</strong>
                            <span>branches</span>
                          </div>
                          <span className="stat-divider is-lead" aria-hidden="true" />
                          <div className="masthead-stat is-primary">
                            {paperTotal > 0 ? (
                              reducedMotion ? (
                                <strong>{paperTotal.toLocaleString()}</strong>
                              ) : (
                                <Counter
                                  value={paperTotal}
                                  duration={0.95}
                                  bounce={0.14}
                                  stagger={0.07}
                                  motionBlur={false}
                                  fade={0.32}
                                  intro={true}
                                  fontSize={isCompact ? 24 : 28}
                                  fontWeight={700}
                                  textColor="var(--ink)"
                                  tabular={true}
                                  className="counter-stat"
                                />
                              )
                            ) : (
                              <strong>—</strong>
                            )}
                            <span>papers</span>
                          </div>
                        </div>
                      );
                      return useDesktopFx ? (
                        <SpotlightCard
                          className="rb-spot-card masthead-stats-card"
                          spotlightColor={spotColor}
                          intensity={0.14}
                          spotlightSize={200}
                          borderGlow={0.5}
                          proximity={0}
                          theme={theme}
                          flare={false}
                        >
                          {statsInner}
                        </SpotlightCard>
                      ) : statsInner;
                    })()
                  ) : null}
                </div>

                {isHome || searchOpen || hasQuery ? (
                  <div className="search-row">
                    <div className="search-wrap">
                      <span className="search-icon"><SearchIcon /></span>
                      <label htmlFor="searchInput" className="sr-only">Search question papers</label>
                      <input
                        id="searchInput"
                        ref={searchInputRef}
                        className="search-input"
                        type="search"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setSearchLimit(90); setBranchFilters([]); }}
                        onBlur={(e) => {
                          if (!query.trim() && !e.currentTarget.closest('.search-row')?.contains(e.relatedTarget)) {
                            setSearchOpen(false);
                          }
                        }}
                        placeholder="Search papers, codes, or branches"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      {query ? (
                        <button type="button" className="search-clear" onClick={() => { setQuery(''); setBranchFilters([]); searchInputRef.current?.focus(); }}>Clear</button>
                      ) : (
                        <kbd className="kbd-hint">/</kbd>
                      )}
                    </div>
                    {activeBranch || activeDept ? (
                      <div className="scope-switch" role="group" aria-label="Search scope">
                        <button type="button" className={`scope-btn ${!searchAllBranches ? 'active' : ''}`} onClick={() => setSearchAllBranches(false)}>In {activeBranch ? activeBranch.id : activeDept.title}</button>
                        <button type="button" className={`scope-btn ${searchAllBranches ? 'active' : ''}`} onClick={() => setSearchAllBranches(true)}>All departments</button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null;

  const pageBodyNode = reducedMotion ? (
    bodyContent
  ) : (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={bodyKey}
        className="body-stage"
        initial={{ opacity: 0, y: isCompact ? 6 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: isCompact ? -4 : -5, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } }}
        transition={{ duration: isCompact ? 0.26 : 0.34, ease: [0.22, 1, 0.36, 1] }}
      >
        {bodyContent}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <>
      {/* Background Layer: calibrated React Bits LetterGlitch across desktop, tablet & phone (CSS fallback only for reduced motion) */}
      {useInteractiveBg ? (
        <div ref={bgLayerRef} className={`rb-bg-layer${isCompact ? ' is-compact' : ''}`} aria-hidden="true">
          <LetterGlitch
            glitchColors={isLight ? GLITCH_COLORS_LIGHT : GLITCH_COLORS_DARK}
            baseColor={isLight ? '#3f3f46' : '#b2b9c7'}
            fontFamily="'JetBrains Mono', ui-monospace, Menlo, monospace"
            fontSize={isCompact ? 11 : 13}
            spacing={isCompact ? 0.55 : 0.72}
            density={isCompact ? 0.76 : 0.8}
            baseOpacity={isLight ? (isCompact ? 0.1 : 0.11) : (isCompact ? 0.12 : 0.13)}
            glitchAmount={isCompact ? 0.3 : 0.34}
            speed={isCompact ? 0.44 : 0.5}
            smooth={true}
            interactive={true}
            cursorRadius={isCompact ? 120 : 185}
            clickEffect="burst"
            flow={0.42}
            edgeFade={isCompact ? 0.08 : 0.12}
            centerFade={isCompact ? 0.3 : 0.46}
            intro={false}
            lightMode={isLight}
            dpr={isCompact ? phoneBgDpr : bgDpr}
          />
        </div>
      ) : (
        <div className="static-grid-fallback" aria-hidden="true" />
      )}

      <div className="app-shell">
        <header className="navbar">
          <div className="container nav-inner">
            <button type="button" className="brand" onClick={goHome}>
              <span className="brand-seal">
                <img src="/assets/jcbust-logo.png" alt="J.C. Bose University of Science and Technology, YMCA logo" width="26" height="26" />
              </span>
              <span className="brand-text" translate="no">
                <span className="brand-name">YMCA PYQ</span>
                <span className="brand-tag">JCBOSEUST</span>
              </span>
            </button>

            <div className="nav-center">
              <PillNav
                items={pillItems}
                activeHref={navActiveHref}
                onItemClick={handleNavClick}
                theme={theme}
                layout="joined"
                size="md"
                surface="solid"
                itemStyle="bare"
                hoverEffect="glide"
                indicator="pill"
                highlightColor={isLight ? '#09090b' : '#eef0f5'}
                highlightTextColor={isLight ? '#ffffff' : '#0c0e12'}
                collapse="never"
                intro={false}
                ariaLabel="Primary navigation"
              />
            </div>

            <div className="nav-right">
              <FlipCard
                width={44}
                height={44}
                radius={22}
                flipped={isLight}
                onFlipChange={(next) => setTheme(next ? 'light' : 'dark')}
                axis="y"
                flipOnClick={true}
                draggable={true}
                tilt={true}
                tiltMax={14}
                glare={true}
                glareOpacity={0.18}
                hoverScale={1.06}
                stiffness={140}
                damping={18}
                shadow={false}
                background={isLight ? '#ffffff' : '#14171f'}
                color={isLight ? '#09090b' : '#eef0f5'}
                ariaLabel={isLight ? 'Light theme active — switch to dark theme' : 'Dark theme active — switch to light theme'}
                className="theme-coin"
                front={<span className="theme-coin-face is-dark" aria-hidden="true"><MoonIcon /></span>}
                back={<span className="theme-coin-face is-light" aria-hidden="true"><SunIcon /></span>}
              />
            </div>
          </div>
        </header>

        <main className="container main-wrap">
          {reducedMotion ? (
            <div className={isWide ? 'wide-shell' : 'reading-shell'}>
              {pageHeaderNode}
              {pageBodyNode}
            </div>
          ) : (
            <AnimatePresence
              mode="wait"
              initial={false}
              onExitComplete={() => {
                if (pendingScrollTopRef.current) {
                  pendingScrollTopRef.current = false;
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
            >
              <motion.div
                key={pageKey}
                className={`motion-stage ${isWide ? 'wide-shell' : 'reading-shell'}`}
                initial={{ opacity: 0, y: isCompact ? 10 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: isCompact ? -6 : -8, transition: { duration: isCompact ? 0.22 : 0.26, ease: [0.4, 0, 0.2, 1] } }}
                transition={{ duration: isCompact ? 0.36 : 0.46, ease: [0.22, 1, 0.36, 1] }}
              >
                {pageHeaderNode}
                {pageBodyNode}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        <footer className="footer">
          <div className="container">
            <div className="footer-grid">
              <div className="footer-brand">
                <button type="button" className="brand footer-brand-btn" onClick={goHome}>
                  <span className="brand-seal is-sm">
                    <img src="/assets/jcbust-logo.png" alt="" width="20" height="20" />
                  </span>
                  <span className="brand-name" translate="no">YMCA PYQ</span>
                </button>
                <p className="footer-desc">
                  B.Tech question papers for J.C. Bose University, YMCA
                </p>
              </div>
              <div className="footer-col">
                <div className="footer-col-title">Explore</div>
                <button type="button" className="footer-link" onClick={goHome}>Departments</button>
                <button type="button" className="footer-link" onClick={openAbout}>About</button>
              </div>
              <div className="footer-col">
                <div className="footer-col-title">Departments</div>
                <div className="footer-dept-links">
                  {DEPARTMENTS.map((d) => (
                    <button key={d.id} type="button" className="footer-link" onClick={() => navigate({ page: 'home', deptId: d.id, branchId: null, sem: null, inOther: false, viewAll: false, subject: null })}>
                      {d.title.replace(' Engineering', '')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="footer-bottom">
              <span className="footer-meta">JCBOSEUST · Faridabad</span>
              <span className="footer-credit">Made by Pushkar Kataria</span>
            </div>
          </div>
        </footer>

        <nav className="mobile-dock" aria-label="Mobile navigation">
          <button type="button" className="mobile-dock-btn" disabled={isHome && !searchOpen} onClick={goUpOneLevel}>
            <BackIcon /><span>Back</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${!isAbout && !hasQuery && !searchOpen ? 'active' : ''}`} onClick={goHome}>
            <GridIcon /><span>Depts</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${!isAbout && (hasQuery || searchOpen) ? 'active' : ''}`} onClick={openSearch}>
            <SearchIcon /><span>Search</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${isAbout ? 'active' : ''}`} onClick={openAbout}>
            <InfoIcon /><span>About</span>
          </button>
        </nav>

        <AnimatePresence>
          {modalPaper ? (
            <motion.div
              key="pdf-modal"
              className="modal-backdrop"
              role="dialog"
              aria-modal="true"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => { if (e.target === e.currentTarget) setModalPaper(null); }}
            >
              <motion.div
                className="modal-dialog"
                initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="modal-header">
                  <div>
                    <h2>{modalPaper.subject}</h2>
                    <div className="modal-sub">{modalPaper.branchId} · {semShort(modalPaper.semester)} · {modalPaper.year}</div>
                  </div>
                  <div className="modal-actions">
                    <a className="btn-secondary" href={encodePath(modalPaper.path)} target="_blank" rel="noopener noreferrer">Open in tab</a>
                    {useDesktopFx ? (
                      <SpecularButton
                        size="sm"
                        radius={8}
                        tint={accent}
                        tintOpacity={0.18}
                        textColor={isLight ? '#0055a4' : '#eef0f5'}
                        lineColor={accent}
                        baseColor={accent}
                        followMouse={false}
                        onClick={() => triggerDownload(encodePath(modalPaper.path), modalPaper.filename)}
                      >
                        Download PDF
                      </SpecularButton>
                    ) : (
                      <a className="btn-download-mobile" href={encodePath(modalPaper.path)} download={modalPaper.filename}>Download PDF</a>
                    )}
                    <button ref={modalCloseRef} type="button" className="icon-btn" aria-label="Close preview" onClick={() => setModalPaper(null)}>×</button>
                  </div>
                </div>
                <div className="modal-body">
                  <iframe src={encodePath(modalPaper.path)} title="PDF Preview" />
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
