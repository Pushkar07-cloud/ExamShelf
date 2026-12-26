import { Component, Suspense, lazy, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import LetterGlitch from './components/LetterGlitch.jsx';
import PillNav from './components/PillNav.jsx';
import FlipCard from './components/FlipCard.jsx';
import SpotlightCard from './components/SpotlightCard.jsx';
import Counter from './components/Counter/Counter.jsx';
import TextType from './components/TextType.jsx';
import Folder from './components/Folder.jsx';
import BorderGlow from './components/BorderGlow.jsx';

const SpecularButton = lazy(() => import('./components/SpecularButton.jsx'));
const PdfPreview = lazy(() => import('./components/PdfPreview.jsx'));

class ChunkErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback(() => this.setState({ hasError: false }))
        : (this.props.fallback || null);
    }
    return this.props.children;
  }
}
const initialPapersPromise = typeof window !== 'undefined'
  ? fetch('/data/papers.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => ({ ok: true, json }))
      .catch(() => ({ ok: false, json: null }))
  : null;

const HERO_PHRASES = [
  'B.Tech Question Papers',
  'ExamShelf - YMCA PYQs',
];

function ExamShelfMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">
      <rect width="100" height="100" rx="22" fill="#0F172A" />
      <g transform="translate(50 50) scale(1.08) translate(-50 -51.3)">
        <path d="M47.6 46.5C47.6 38.2 38.2 32.0 19.5 31.0C17.6 30.9 16.0 32.4 16.0 34.3V57.5C16.0 59.3 17.4 60.8 19.2 61.0C33.4 62.6 42.6 66.8 46.2 72.6C46.9 73.7 47.6 73.2 47.6 72.0V46.5Z" fill="#F8F6F0" />
        <path d="M52.4 46.5C52.4 38.2 61.8 32.0 80.5 31.0C82.4 30.9 84.0 32.4 84.0 34.3V57.5C84.0 59.3 82.6 60.8 80.8 61.0C66.6 62.6 57.4 66.8 53.8 72.6C53.1 73.7 52.4 73.2 52.4 72.0V46.5Z" fill="#D4C9A8" />
        <path d="M18.5 67.2C31.8 68.2 41.8 71.8 48.0 77.6" stroke="#F8F6F0" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M81.5 67.2C68.2 68.2 58.2 71.8 52.0 77.6" stroke="#D4C9A8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M26.5 25.0C36.0 26.2 43.2 29.8 48.0 35.6" stroke="#F8F6F0" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M73.5 25.0C64.0 26.2 56.8 29.8 52.0 35.6" stroke="#D4C9A8" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const GLITCH_COLORS_DARK = ['#3b3f52', '#5e6ad2', '#828fff'];
const GLITCH_COLORS_LIGHT = ['#a1a1a6', '#4c8ed9', '#0066cc'];

function highlightMatch(text, term) {
  const s = String(text || '');
  const q = String(term || '').trim();
  if (!q || q.length < 2) return s;
  const fullEsc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tokens = [...new Set(
    q.split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2)
  )].sort((a, b) => b.length - a.length);
  const patternParts = [fullEsc, ...tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))];
  const uniqueParts = [...new Set(patternParts)];
  const re = new RegExp(`(${uniqueParts.join('|')})`, 'gi');
  const parts = s.split(re);
  if (parts.length <= 1) return s;
  const matchSet = new Set([q.toLowerCase(), ...tokens.map((t) => t.toLowerCase())]);
  return parts.map((part, i) => (
    matchSet.has(part.toLowerCase())
      ? <mark key={i} className="search-hl">{part}</mark>
      : part
  ));
}

const BookmarkIcon = ({ filled = false }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
  </svg>
);

const ArrowUpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m18 15-6-6-6 6" />
  </svg>
);

const DEPARTMENTS = [
  {
    id: 'mechanical',
    title: 'Mechanical Engineering',
    description: 'ME, Robotics & AI, and Hindi Medium',
    ids: ['ME', 'RAI', 'ME-Hindi'],
    folderColor: '#4d6480',
  },
  {
    id: 'computing',
    title: 'Computer Engineering',
    description: 'CSE and Information Technology',
    ids: ['CSE', 'IT'],
    folderColor: '#4e5dc0',
  },
  {
    id: 'electronics',
    title: 'Electronics Engineering',
    description: 'ECE, ENC, IoT, and Electronics',
    ids: ['ECE', 'ENC', 'IoT', 'ELX'],
    folderColor: '#2a7b76',
  },
  {
    id: 'electrical',
    title: 'Electrical Engineering',
    description: 'EE and Instrumentation Control',
    ids: ['EE', 'EIC'],
    folderColor: '#5b6375',
  },
  {
    id: 'civil',
    title: 'Civil & Environmental',
    description: 'Civil and Environmental Engineering',
    ids: ['CVL', 'ENV'],
    folderColor: '#3b7a57',
  },
];

// Lightweight branch metadata so refreshing /branch/* renders the exact title & breadcrumb on frame 1
const BRANCH_META = {
  Common: { id: 'Common', name: 'Common & Fresher Year', shortCode: 'Common' },
  CSE: { id: 'CSE', name: 'Computer Science & Engg.', shortCode: 'CSE · DS · AIML' },
  IT: { id: 'IT', name: 'Information Technology', shortCode: 'IT' },
  RAI: { id: 'RAI', name: 'Robotics & Artificial Intelligence', shortCode: 'RAI' },
  ECE: { id: 'ECE', name: 'Electronics & Communication', shortCode: 'ECE' },
  ENC: { id: 'ENC', name: 'Electronics & Computer', shortCode: 'ENC' },
  IoT: { id: 'IoT', name: 'Electronics Engineering (IoT)', shortCode: 'IoT' },
  EIC: { id: 'EIC', name: 'Electronics & Instrumentation', shortCode: 'EIC' },
  ELX: { id: 'ELX', name: 'Electronics Engineering', shortCode: 'ELX' },
  EE: { id: 'EE', name: 'Electrical Engineering', shortCode: 'EE' },
  ME: { id: 'ME', name: 'Mechanical Engineering', shortCode: 'ME' },
  'ME-Hindi': { id: 'ME-Hindi', name: 'Mechanical Engg. (Hindi)', shortCode: 'ME-Hindi' },
  CVL: { id: 'CVL', name: 'Civil Engineering', shortCode: 'Civil' },
  ENV: { id: 'ENV', name: 'Environmental Engineering', shortCode: 'ENV' },
};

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

const HomeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
    <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);

const ClockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
  </svg>
);

const CalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" />
  </svg>
);

function isValidIsoDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(`${s}T00:00:00`);
  return !Number.isNaN(d.getTime());
}

function toIsoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getExamDateBounds() {
  const min = new Date();
  min.setHours(0, 0, 0, 0);
  const max = new Date(min);
  max.setDate(max.getDate() + 365);
  const savedMin = new Date(min);
  savedMin.setDate(savedMin.getDate() - 30);
  return { minStr: toIsoDate(min), maxStr: toIsoDate(max), savedMinStr: toIsoDate(savedMin) };
}

function isExamDateInRange(s, allowRecentPast = false) {
  if (!isValidIsoDate(s)) return false;
  const { minStr, maxStr, savedMinStr } = getExamDateBounds();
  return s >= (allowRecentPast ? savedMinStr : minStr) && s <= maxStr;
}

const BAD_LABEL_TOKENS = new Set([
  'bc', 'mc', 'mf', 'bkl', 'mkc', 'bkm', 'bkb', 'bsdk', 'bshdk', 'bsdi',
  'fuck', 'fuk', 'fck', 'fucker', 'fucking', 'shit', 'shitty', 'bitch', 'btch',
  'ass', 'asshole', 'bastard', 'dick', 'cock', 'cunt', 'pussy', 'porn', 'sex',
  'sexy', 'boob', 'boobs', 'tits', 'slut', 'hoe', 'whore', 'cum', 'fag',
  'nigga', 'nigger', 'retard', 'gand', 'gandu', 'lund', 'lauda', 'lawda', 'loda',
  'laude', 'lawde', 'lode', 'chut', 'choot', 'chutia', 'chutiya', 'chutiye',
  'chutya', 'randi', 'raand', 'rndi', 'harami', 'haramkhor', 'haramzada',
  'haramzadi', 'kamina', 'kamine', 'kutta', 'kutte', 'kutti', 'suar', 'jhatu',
  'tatte', 'muth', 'bhadwa', 'bhadwe', 'hijra', 'chakka', 'bakchod', 'bakchodi',
  'madarchod', 'maderchod', 'mdrchod', 'bhenchod', 'behenchod', 'bhosda',
  'bhosdi', 'bhosdike', 'gaand', 'gaandu',
]);

const BAD_LABEL_PARTS = [
  'madarchod', 'maderchod', 'mdrchod', 'bhenchod', 'behenchod', 'bhosdike',
  'bhosdi', 'bhosda', 'chutiya', 'chutiyapa', 'chutmar', 'motherfuck',
  'asshole', 'bhadwa', 'bhadwe', 'haramzad', 'bakchod', 'fuck', 'randik',
];

function hasProfanity(text) {
  const raw = String(text || '').toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b')
    .replace(/\*/g, '');
  if (!raw.trim()) return false;
  const tokens = raw.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tok of tokens) {
    const collapsed = tok.replace(/(.)\1+/g, '$1');
    if (BAD_LABEL_TOKENS.has(tok) || BAD_LABEL_TOKENS.has(collapsed)) return true;
  }
  const compact = tokens.join('').replace(/(.)\1+/g, '$1');
  return BAD_LABEL_PARTS.some((w) => compact.includes(w.replace(/(.)\1+/g, '$1')));
}

function downloadExamIcs(label, dateStr) {
  if (!isExamDateInRange(dateStr, true)) return;
  const compact = dateStr.replace(/-/g, '');
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + 1);
  const next = toIsoDate(d).replace(/-/g, '');
  const safeRaw = hasProfanity(label) ? 'End-Sem Exams' : String(label || 'End-Sem Exams');
  const cleanLabel = safeRaw.replace(/[\r\n,;\\]/g, ' ').trim();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ExamShelf//End-Sem Countdown//EN',
    'BEGIN:VEVENT',
    `UID:ymca-pyq-${compact}@ymca-pyq.pages.dev`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${cleanLabel} (ExamShelf)`,
    'DESCRIPTION:Countdown tracked in ExamShelf (https://ymca-pyq.pages.dev)',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'end-sem'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ExamCountdownWidget() {
  const [saved, setSaved] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('ymca-pyq-exam-date-v1') || 'null');
      if (!raw || !isExamDateInRange(raw.date, true)) return null;
      return {
        label: hasProfanity(raw.label) ? 'End-Sem Exams' : (String(raw.label || '').trim().slice(0, 40) || 'End-Sem Exams'),
        date: raw.date,
      };
    } catch { return null; }
  });
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState('End-Sem Exams');
  const [draftDate, setDraftDate] = useState('');
  const [formError, setFormError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!saved) return undefined;
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [saved]);

  const startEdit = () => {
    setDraftLabel(saved?.label || 'End-Sem Exams');
    setDraftDate(saved?.date && isExamDateInRange(saved.date) ? saved.date : '');
    setFormError('');
    setEditing(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = draftLabel.trim().slice(0, 40) || 'End-Sem Exams';
    if (hasProfanity(cleaned)) {
      setFormError('Please use a clean, respectful exam name.');
      return;
    }
    if (!isExamDateInRange(draftDate, false)) {
      setFormError('Pick a date between today and 1 year from now.');
      return;
    }
    const next = { label: cleaned, date: draftDate };
    setSaved(next);
    try { localStorage.setItem('ymca-pyq-exam-date-v1', JSON.stringify(next)); } catch {}
    setFormError('');
    setNow(Date.now());
    setEditing(false);
  };

  const handleClear = () => {
    setSaved(null);
    setFormError('');
    setEditing(false);
    try { localStorage.removeItem('ymca-pyq-exam-date-v1'); } catch {}
  };

  if (editing) {
    const { minStr, maxStr } = getExamDateBounds();
    return (
      <form className="exam-widget is-editing" onSubmit={handleSave} noValidate aria-label="Set End-Sem exam date">
        <div className="exam-widget-head">
          <span className="exam-widget-icon"><ClockIcon /></span>
          <strong>End-Sem countdown</strong>
          <span className="exam-widget-note">Saved privately on this device · max 1 year ahead</span>
        </div>
        <div className="exam-widget-form">
          <input
            type="text"
            className="exam-input"
            value={draftLabel}
            onChange={(e) => { setDraftLabel(e.target.value); if (formError) setFormError(''); }}
            placeholder="Exam label (e.g. Odd End-Sem)"
            maxLength={40}
            aria-label="Exam label"
          />
          <input
            type="date"
            className="exam-input"
            value={draftDate}
            min={minStr}
            max={maxStr}
            onChange={(e) => { setDraftDate(e.target.value); if (formError) setFormError(''); }}
            required
            aria-label="Exam start date"
          />
          <div className="exam-widget-actions">
            <button type="submit" className="exam-btn is-primary">Save</button>
            <button type="button" className="exam-btn" onClick={() => { setFormError(''); setEditing(false); }}>Cancel</button>
            {saved ? <button type="button" className="exam-btn is-muted" onClick={handleClear}>Clear</button> : null}
          </div>
        </div>
        {formError ? <p className="exam-widget-error" role="alert">{formError}</p> : null}
      </form>
    );
  }

  if (!saved) {
    return (
      <section className="exam-widget is-empty" aria-label="End-Sem exam countdown">
        <div className="exam-widget-main">
          <span className="exam-widget-icon"><ClockIcon /></span>
          <div className="exam-widget-copy">
            <strong>End-Sem countdown</strong>
            <span>Set your exam start date to track days left offline (no account needed).</span>
          </div>
        </div>
        <button type="button" className="exam-btn is-primary" onClick={startEdit}>Set date</button>
      </section>
    );
  }

  const targetMs = new Date(`${saved.date}T09:00:00`).getTime();
  const targetMidnight = new Date(`${saved.date}T00:00:00`).getTime();
  const nowDate = new Date(now);
  const todayMidnight = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const dayDiff = Math.round((targetMidnight - todayMidnight) / 86400000);
  const isToday = dayDiff === 0;
  const isFuture = dayDiff > 0;
  const diffMs = Math.max(0, targetMs - now);
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  const pastDays = Math.max(1, Math.abs(dayDiff));
  const fmtDate = new Date(`${saved.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section className="exam-widget" aria-label="End-Sem exam countdown">
      <div className="exam-widget-main">
        <span className="exam-widget-icon"><ClockIcon /></span>
        <div className="exam-widget-copy">
          <strong>{saved.label}</strong>
          <span>
            {isToday ? 'Starts today' : isFuture ? `Starts ${fmtDate}` : `Started ${pastDays} day${pastDays === 1 ? '' : 's'} ago · ${fmtDate}`}
          </span>
        </div>
      </div>
      {isFuture && diffMs > 0 ? (
        <div className="exam-countdown" aria-live="polite">
          <div><strong className="exam-num">{days}</strong><span>days</span></div>
          <span className="exam-sep" aria-hidden="true">:</span>
          <div><strong className="exam-num">{String(hours).padStart(2, '0')}</strong><span>hrs</span></div>
          <span className="exam-sep" aria-hidden="true">:</span>
          <div><strong className="exam-num">{String(mins).padStart(2, '0')}</strong><span>min</span></div>
        </div>
      ) : null}
      <div className="exam-widget-actions">
        <button type="button" className="exam-btn" onClick={() => downloadExamIcs(saved.label, saved.date)} title="Add to Apple / Google Calendar">
          <CalendarIcon /><span>Calendar</span>
        </button>
        <button type="button" className="exam-btn" onClick={startEdit}>Edit</button>
      </div>
    </section>
  );
}

const InfoIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
  </svg>
);

function encodePath(p) {
  const clean = String(p || '').replace(/^\/+/, '');
  return clean ? `/${clean.split('/').map(encodeURIComponent).join('/')}` : '/';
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

function yearNum(y) {
  const s = String(y || '').trim();
  return /^\d{4}$/.test(s) ? Number(s) : 0;
}

function parseRoute(pathname, hash, search = '') {
  const cleanHash = hash && hash.startsWith('#/') ? hash.slice(2) : '';
  const empty = { page: 'home', deptId: null, branchId: null, sem: null, inOther: false, viewAll: false, subject: null };
  const raw = cleanHash || (pathname || '/').replace(/^\/+/, '');
  const qsSubject = (() => {
    try { return new URLSearchParams(search || '').get('subject') || ''; } catch { return ''; }
  })();
  if (!raw) return empty;
  const parts = raw.split('/').filter(Boolean);
  if (!parts.length) return empty;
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
          if (qsSubject) next.subject = qsSubject;
          else if (parts[5] === 'all') next.viewAll = true;
          else if (parts[5]) next.subject = safeDecode(parts[5]);
        } else if (qsSubject) {
          next.subject = qsSubject;
        } else if (parts[4] === 'all') {
          next.viewAll = true;
        } else if (parts[4]) {
          next.subject = safeDecode(parts[4]);
        }
      }
    }
    return next;
  }
  return empty;
}

function buildPath(r) {
  if (r.page === 'about') return '/about';
  if (r.branchId) {
    let p = `/branch/${encodeURIComponent(r.branchId)}`;
    if (r.sem !== null) {
      p += `/sem/${r.sem}`;
      if (r.inOther) p += '/other';
      if (r.subject) {
        if (r.subject.includes('/')) {
          p += `?subject=${encodeURIComponent(r.subject)}`;
        } else {
          p += `/${encodeURIComponent(r.subject)}`;
        }
      } else if (r.viewAll) {
        p += '/all';
      }
    }
    return p;
  }
  if (r.deptId) return `/dept/${encodeURIComponent(r.deptId)}`;
  return '/';
}

function renderFormattedNumber(num) {
  return num.toLocaleString().split(',').flatMap((part, idx, arr) => (
    idx < arr.length - 1 ? [part, <span key={idx} className="num-comma">,</span>] : [part]
  ));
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

function folderDocLabel(name) {
  const raw = String(name || '').trim();
  if (!raw) return 'Notes';
  const low = raw.toLowerCase().replace(/\s+/g, ' ');
  const MAP = [
    ['mathematics-iii', 'Maths 3'],
    ['mathematics iii', 'Maths 3'],
    ['mathematics-ii', 'Maths 2'],
    ['mathematics ii', 'Maths 2'],
    ['mathematics-i', 'Maths 1'],
    ['mathematics i', 'Maths 1'],
    ['economics', 'Econ'],
    ['english', 'English'],
    ['programming for problem solving', 'PPS'],
    ['basic electrical', 'Elec'],
    ['basics of electronics', 'Elex'],
    ['basics of mechanical', 'Mech'],
    ['database management', 'DBMS'],
    ['operating system', 'OS'],
    ['data structure', 'DSA'],
    ['computer network', 'Netwks'],
    ['computer architecture', 'CAO'],
    ['discrete math', 'Disc'],
    ['object oriented', 'OOP'],
    ['software engineering', 'SWE'],
    ['design & analysis of algorithm', 'DAA'],
    ['design and analysis of algorithm', 'DAA'],
    ['machine learning', 'ML'],
    ['deep learning', 'DL'],
    ['artificial intelligence', 'AI'],
    ['digital signal', 'DSP'],
    ['digital electronic', 'Digital'],
    ['analog electronic', 'Analog'],
    ['signal', 'Signals'],
    ['control system', 'Control'],
    ['microprocessor', 'MPMC'],
    ['communication', 'Comms'],
    ['electromagnetic', 'Fields'],
    ['power electronic', 'Power'],
    ['power system', 'Power'],
    ['electric machine', 'Mach'],
    ['strength of material', 'SOM'],
    ['fluid mechanic', 'Fluids'],
    ['heat transfer', 'Heat'],
    ['thermodynamic', 'Thermo'],
    ['theory of machine', 'TOM'],
    ['machine design', 'Design'],
    ['kinematics & dynamics', 'KDM'],
    ['kinematics and dynamics', 'KDM'],
    ['mechatronic', 'Mecht'],
    ['environmental chemistry', 'EnvChm'],
    ['environment', 'EVS'],
    ['chemistry', 'Chem'],
    ['physics', 'Physics'],
    ['robotics', 'Robots'],
    ['compiler', 'Compil'],
    ['theory of computation', 'TOC'],
    ['embedded', 'Embed'],
    ['soft computing', 'SoftC'],
    ['industrial', 'Ind'],
    ['manufacturing', 'Manuf'],
    ['mathematics', 'Maths'],
    ['probability', 'Prob'],
    ['engineering', 'Engg'],
  ];
  for (const [needle, label] of MAP) {
    if (low.includes(needle)) return label;
  }
  const base = raw.replace(/\([^)]*\)/g, ' ').replace(/[()]/g, ' ').trim();
  const stop = new Set(['of', 'and', '&', 'in', 'for', 'to', 'the', 'with', 'using', 'on', 'a', 'an', 'by', 'basics', 'basic', 'introduction', 'elements', 'fundamentals']);
  const words = base.split(/[\s\-/&,:]+/).filter((w) => w && !stop.has(w.toLowerCase()));
  const first = words[0] || base.split(/\s+/)[0] || 'Paper';
  return first.length <= 7 ? first : first.slice(0, 6);
}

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

function FitHeading({ children, className, mode = 'page' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.removeProperty('font-size');
      el.style.removeProperty('white-space');
      el.style.removeProperty('margin-bottom');
      el.style.removeProperty('max-width');
      el.style.removeProperty('transform');
      el.style.removeProperty('--h-sx');
      el.style.removeProperty('--h-sy');
      if (mode !== 'about') return;
      const vw = window.innerWidth;
      if (vw <= 720) return;
      const parentW = el.parentElement ? el.parentElement.getBoundingClientRect().width : vw - 64;
      const cs = el.parentElement ? getComputedStyle(el.parentElement) : null;
      const innerW = parentW - (cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 0);
      const targetW = Math.max(260, innerW * 0.97);
      const prevDisplay = el.style.display;
      const prevWidth = el.style.width;
      const prevMax = el.style.maxWidth;
      const prevTransform = el.style.transform;
      el.style.display = 'inline-block';
      el.style.width = 'auto';
      el.style.maxWidth = 'none';
      el.style.whiteSpace = 'nowrap';
      el.style.transform = 'none';
      el.style.fontSize = '40px';
      const natW = el.getBoundingClientRect().width || 1;
      el.style.display = prevDisplay;
      el.style.width = prevWidth;
      el.style.maxWidth = prevMax;
      el.style.transform = prevTransform;

      const sx = 1.18;
      const sy = 1.3;
      const fs = Math.min(72, Math.max(28, (targetW / (natW * sx)) * 40));
      el.style.fontSize = `${fs.toFixed(1)}px`;
      el.style.whiteSpace = 'nowrap';
      el.style.maxWidth = 'none';
      el.style.transform = `scale(${sx}, ${sy})`;
      el.style.marginBottom = `${Math.round(fs * (sy - 0.88) + 18)}px`;
    };
    fit();
    let alive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (alive) fit(); });
    }
    window.addEventListener('resize', fit);
    return () => { alive = false; window.removeEventListener('resize', fit); };
  }, [children, mode]);
  return <h1 ref={ref} className={className}>{children}</h1>;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('ymca-pyq-theme');
      if (saved === 'light' || saved === 'dark') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
    } catch {}
    return 'dark';
  });
  const [data, setData] = useState({ branches: [], papers: [], loaded: false, error: null });
  const [cachedTotals] = useState(() => {
    try {
      const raw = localStorage.getItem('ymca-pyq-totals-v1');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname, window.location.hash, window.location.search));
  const [query, setQuery] = useState(() => {
    try { return new URLSearchParams(window.location.search).get('q') || ''; } catch { return ''; }
  });
  const [searchOpen, setSearchOpen] = useState(() => {
    try {
      return window.location.pathname === '/search' || Boolean(new URLSearchParams(window.location.search).get('q'));
    } catch { return false; }
  });
  const [searchAllBranches, setSearchAllBranches] = useState(false);
  const [searchLimit, setSearchLimit] = useState(90);
  const [branchFilters, setBranchFilters] = useState([]);
  const [showElectives, setShowElectives] = useState(false);
  const [modalPaper, setModalPaper] = useState(null);
  const [hoveredSem, setHoveredSem] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ymca-pyq-bookmarks-v1') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const [recentIds, setRecentIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ymca-pyq-recent-v1') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const [cachedPdfPaths, setCachedPdfPaths] = useState(() => new Set());
  const [showSaved, setShowSaved] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const searchInputRef = useRef(null);
  const searchBarRef = useRef(null);
  const bodyStageRef = useRef(null);
  const searchFlipRef = useRef(null);
  const activeSearchAnimRef = useRef(null);
  const activeBodyAnimRef = useRef(null);
  const modalCloseRef = useRef(null);
  const lastFocusRef = useRef(null);
  const modalHistoryRef = useRef(false);
  const ignoreModalPopRef = useRef(false);
  const focusTimerRef = useRef(null);
  const scrollProgressRef = useRef(null);
  const folderHoverTimerRef = useRef(null);
  const folderAnchorRef = useRef({ x: 0, y: 0, sem: null });
  const pendingSearchFocusRef = useRef(false);
  const themeBtnWrapRef = useRef(null);
  const themeVtRef = useRef(null);
  const themeFadeTimerRef = useRef(null);
  const [hasNavigated, setHasNavigated] = useState(false);
  const bgLayerRef = useRef(null);
  const bgDpr = useMemo(() => (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.25) : 1), []);
  const phoneBgDpr = 1;

  const isLight = theme === 'light';
  const accent = isLight ? '#0066cc' : '#828fff';
  const spotColor = isLight ? 'rgba(0, 102, 204, 0.07)' : 'rgba(130, 143, 255, 0.15)';

  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true;
  });
  const [isCompact, setIsCompact] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches;
  });
  const [isTiny, setIsTiny] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 400px)').matches;
  });
  const [isTabletOrMobile, setIsTabletOrMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 1024px)').matches;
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
    const mqTiny = window.matchMedia('(max-width: 400px)');
    const mqTab = window.matchMedia('(max-width: 1024px)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsCompact(mqSmall.matches || mqCoarse.matches);
      setIsTiny(mqTiny.matches);
      setIsTabletOrMobile(mqTab.matches);
      setFinePointer(mqFine.matches);
      setReducedMotion(mqReduce.matches);
    };
    sync();
    [mqSmall, mqTiny, mqTab, mqCoarse, mqFine, mqReduce].forEach((m) => m.addEventListener && m.addEventListener('change', sync));
    return () => [mqSmall, mqTiny, mqTab, mqCoarse, mqFine, mqReduce].forEach((m) => m.removeEventListener && m.removeEventListener('change', sync));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const res = await installPrompt.userChoice;
      if (res && res.outcome === 'accepted') setIsInstalled(true);
    } catch {}
    setInstallPrompt(null);
  }, [installPrompt]);

  const useDesktopFx = finePointer && !isCompact && !reducedMotion;
  const useInteractiveBg = !reducedMotion;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isLight ? '#f5f5f7' : '#08090a');
  }, [theme, isLight]);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e) => {
      try {
        const saved = localStorage.getItem('ymca-pyq-theme');
        if (saved === 'light' || saved === 'dark') return;
      } catch {}
      setTheme(e.matches ? 'light' : 'dark');
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  const fetchPapersIndex = useCallback((useInitial = false) => {
    const req = (useInitial && initialPapersPromise)
      ? initialPapersPromise
      : fetch('/data/papers.json')
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
          .then((json) => ({ ok: true, json }))
          .catch(() => ({ ok: false, json: null }));
    return req.then((res) => {
      if (!res.ok || !res.json) {
        setData({ branches: [], papers: [], loaded: true, error: 'Could not load papers index' });
        return;
      }
      const branches = res.json.branches || [];
      const papers = res.json.papers || [];
      setData({ branches, papers, loaded: true, error: null });
      try {
        const byDept = {};
        const byBranch = {};
        for (const p of papers) byBranch[p.branchId] = (byBranch[p.branchId] || 0) + 1;
        for (const d of DEPARTMENTS) byDept[d.id] = d.ids.reduce((s, id) => s + (byBranch[id] || 0), 0);
        localStorage.setItem('ymca-pyq-totals-v1', JSON.stringify({ total: papers.length, byDept }));
      } catch {}
    });
  }, []);

  useEffect(() => {
    let alive = true;
    const req = initialPapersPromise || fetch('/data/papers.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => ({ ok: true, json }))
      .catch(() => ({ ok: false, json: null }));
    req.then((res) => {
      if (!alive) return;
      if (!res.ok || !res.json) {
        setData({ branches: [], papers: [], loaded: true, error: 'Could not load papers index' });
        return;
      }
      const branches = res.json.branches || [];
      const papers = res.json.papers || [];
      setData({ branches, papers, loaded: true, error: null });
      try {
        const byDept = {};
        const byBranch = {};
        for (const p of papers) byBranch[p.branchId] = (byBranch[p.branchId] || 0) + 1;
        for (const d of DEPARTMENTS) byDept[d.id] = d.ids.reduce((s, id) => s + (byBranch[id] || 0), 0);
        localStorage.setItem('ymca-pyq-totals-v1', JSON.stringify({ total: papers.length, byDept }));
      } catch {}
    });
    return () => { alive = false; };
  }, []);

  const retryLoadPapers = useCallback(() => {
    setData({ branches: [], papers: [], loaded: false, error: null });
    fetchPapersIndex(false);
  }, [fetchPapersIndex]);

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
    try { localStorage.setItem('ymca-pyq-bookmarks-v1', JSON.stringify(bookmarks)); } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try { localStorage.setItem('ymca-pyq-recent-v1', JSON.stringify(recentIds)); } catch {}
  }, [recentIds]);

  const syncCachedPdfs = useCallback(async () => {
    if (typeof caches === 'undefined') return;
    try {
      const cache = await caches.open('ymca-pyq-pdfs-v2');
      const keys = await cache.keys();
      setCachedPdfPaths(new Set(keys.map((req) => new URL(req.url).pathname)));
    } catch {}
  }, []);

  useEffect(() => {
    syncCachedPdfs();
  }, [syncCachedPdfs]);

  const toggleBookmark = useCallback((paperId) => {
    setBookmarks((prev) => (prev.includes(paperId) ? prev.filter((id) => id !== paperId) : [paperId, ...prev]));
  }, []);

  const recordRecent = useCallback((paper) => {
    if (!paper) return;
    if (paper.id) {
      setRecentIds((prev) => [paper.id, ...prev.filter((id) => id !== paper.id)].slice(0, 12));
    }
  }, []);

  const openModal = useCallback((paper) => {
    lastFocusRef.current = document.activeElement;
    if (!modalHistoryRef.current) {
      try {
        window.history.pushState({ ...(window.history.state || {}), ymcaModal: true }, '', window.location.href);
        modalHistoryRef.current = true;
      } catch {}
    }
    setModalPaper(paper);
    recordRecent(paper);
  }, [recordRecent]);

  const restoreModalFocus = useCallback(() => {
    const prev = lastFocusRef.current;
    lastFocusRef.current = null;
    if (prev && typeof prev.focus === 'function') {
      requestAnimationFrame(() => {
        if (document.contains(prev)) prev.focus();
      });
    }
  }, []);

  const closeModal = useCallback(() => {
    setModalPaper(null);
    if (modalHistoryRef.current) {
      modalHistoryRef.current = false;
      ignoreModalPopRef.current = true;
      try {
        window.history.back();
      } catch {
        ignoreModalPopRef.current = false;
      }
    }
    restoreModalFocus();
  }, [restoreModalFocus]);

  useEffect(() => {
    let ticking = false;
    const applyScroll = () => {
      ticking = false;
      const y = window.scrollY || 0;
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const pct = max > 120 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (scrollProgressRef.current) {
        scrollProgressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      setShowScrollTop((prev) => {
        const next = y > 420;
        return prev === next ? prev : next;
      });
      if (bgLayerRef.current) {
        if (!useInteractiveBg || isCompact) {
          bgLayerRef.current.style.transform = 'translate3d(0, 0, 0)';
        } else {
          const drift = -Math.min(140, Math.max(0, y * 0.14));
          bgLayerRef.current.style.transform = `translate3d(0, ${drift.toFixed(1)}px, 0)`;
        }
      }
    };
    const onScroll = () => {
      clearTimeout(folderHoverTimerRef.current);
      if (folderAnchorRef.current.sem !== null) {
        folderAnchorRef.current = { x: 0, y: 0, sem: null };
        setHoveredSem((prev) => (prev === null ? prev : null));
      }
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(applyScroll);
      }
    };
    applyScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(folderHoverTimerRef.current);
      window.removeEventListener('scroll', onScroll);
    };
  }, [route, useInteractiveBg, isCompact]);

  useEffect(() => {
    // Seamlessly upgrade legacy #/... URLs to clean paths (no #/)
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const upgraded = buildPath(parseRoute(window.location.pathname, window.location.hash, window.location.search));
      window.history.replaceState(null, '', upgraded);
    }
    const onPop = () => {
      if (ignoreModalPopRef.current) {
        ignoreModalPopRef.current = false;
        return;
      }
      if (modalHistoryRef.current) {
        modalHistoryRef.current = false;
        setModalPaper(null);
        restoreModalFocus();
        return;
      }
      setHasNavigated(true);
      setRoute(parseRoute(window.location.pathname, window.location.hash, window.location.search));
      setBranchFilters([]);
      setShowElectives(false);
      setShowSaved(false);
      setModalPaper(null);
      const nextQ = (() => {
        try { return new URLSearchParams(window.location.search).get('q') || ''; } catch { return ''; }
      })();
      setQuery(nextQ);
      setSearchLimit(90);
      setSearchOpen(window.location.pathname === '/search' || Boolean(nextQ));
      setSearchAllBranches(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [restoreModalFocus]);

  useEffect(() => {
    clearTimeout(folderHoverTimerRef.current);
    folderAnchorRef.current = { x: 0, y: 0, sem: null };
    setHoveredSem(null);
  }, [route.page, route.deptId, route.branchId, route.sem]);

  useEffect(() => () => {
    clearTimeout(focusTimerRef.current);
    clearTimeout(themeFadeTimerRef.current);
  }, []);

  const handleThemeToggle = useCallback((nextLight) => {
    const nextTheme = nextLight ? 'light' : 'dark';
    if (nextTheme === theme) return;

    const root = document.documentElement;
    const applyThemeNow = () => {
      root.setAttribute('data-theme', nextTheme);
      const meta = document.getElementById('metaThemeColor');
      if (meta) meta.setAttribute('content', nextLight ? '#f5f5f7' : '#08090a');
      try { localStorage.setItem('ymca-pyq-theme', nextTheme); } catch {}
      setTheme(nextTheme);
    };

    if (reducedMotion) {
      applyThemeNow();
      return;
    }

    // Fallback smooth cross-fade for browsers without the View Transitions API
    if (typeof document.startViewTransition !== 'function') {
      clearTimeout(themeFadeTimerRef.current);
      root.classList.add('theme-fading');
      applyThemeNow();
      themeFadeTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-fading');
      }, 500);
      return;
    }

    // React Bits-style circular clip-path reveal radiating from the theme coin
    try { themeVtRef.current?.skipTransition?.(); } catch {}
    const rect = themeBtnWrapRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 36;
    const y = rect ? rect.top + rect.height / 2 : 36;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.classList.add('theme-vt-active');
    let vt;
    try {
      vt = document.startViewTransition(() => {
        flushSync(applyThemeNow);
      });
    } catch {
      root.classList.remove('theme-vt-active');
      applyThemeNow();
      return;
    }
    themeVtRef.current = vt;

    vt.ready.then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 540,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    }).catch(() => {});

    vt.finished.finally(() => {
      if (themeVtRef.current === vt) themeVtRef.current = null;
      root.classList.remove('theme-vt-active');
    });
  }, [theme, reducedMotion]);

  useEffect(() => {
    document.body.classList.toggle('modal-open', Boolean(modalPaper));
    if (modalPaper && modalCloseRef.current) modalCloseRef.current.focus();
  }, [modalPaper]);

  const indexes = useMemo(() => {
    const branchMap = new Map(data.branches.map((b) => [b.id, b]));
    const paperMap = new Map();
    const papersByBranch = new Map();
    const papersByKey = new Map();
    for (const p of data.papers) {
      paperMap.set(p.id, p);
      if (!papersByBranch.has(p.branchId)) papersByBranch.set(p.branchId, []);
      papersByBranch.get(p.branchId).push(p);
      if (p.canonicalKey) {
        if (!papersByKey.has(p.canonicalKey)) papersByKey.set(p.canonicalKey, []);
        papersByKey.get(p.canonicalKey).push(p);
      }
    }
    const deptTotals = {};
    for (const d of DEPARTMENTS) {
      deptTotals[d.id] = d.ids.reduce((sum, id) => sum + (papersByBranch.get(id)?.length || 0), 0);
    }
    return { branchMap, paperMap, papersByBranch, papersByKey, deptTotals };
  }, [data]);

  const bookmarksSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const branchPapers = useCallback((bId) => indexes.papersByBranch.get(bId) || [], [indexes]);

  const branchSemesters = useCallback((bId) => {
    const sems = new Set(branchPapers(bId).map((p) => p.semester));
    if (bId !== 'Common') {
      sems.add(1);
      sems.add(2);
    }
    return [...sems].sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
  }, [branchPapers]);

  const getFirstYearAllPapers = useCallback((bId, sem) => {
    const keyToSubj = new Map();
    const labelCounts = new Map();
    for (const p of data.papers) {
      if (p.semester !== sem) continue;
      if (!p.canonicalKey) continue;
      if (p.branchId === bId && !keyToSubj.has(p.canonicalKey)) {
        keyToSubj.set(p.canonicalKey, p.subject);
      }
      if (!labelCounts.has(p.canonicalKey)) labelCounts.set(p.canonicalKey, new Map());
      const m = labelCounts.get(p.canonicalKey);
      m.set(p.subject, (m.get(p.subject) || 0) + 1);
    }
    for (const [ck, m] of labelCounts.entries()) {
      if (!keyToSubj.has(ck)) {
        let best = '';
        let bestN = -1;
        for (const [nm, n] of m.entries()) {
          if (n > bestN) { best = nm; bestN = n; }
        }
        keyToSubj.set(ck, best);
      }
    }
    const seen = new Set();
    const out = [];
    for (const p of data.papers) {
      if (p.semester !== sem) continue;
      const k = `${p.branchId}|${p.canonicalKey || p.subject}|${p.year}|${p.filename}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        ...p,
        mappedSubject: (p.canonicalKey && keyToSubj.get(p.canonicalKey)) || p.subject,
      });
    }
    const yrNum = (y) => (/^\d{4}$/.test(String(y)) ? Number(y) : 0);
    out.sort((a, b) => {
      const aOwn = a.branchId === bId ? 0 : 1;
      const bOwn = b.branchId === bId ? 0 : 1;
      if (aOwn !== bOwn) return aOwn - bOwn;
      const yd = yrNum(b.year) - yrNum(a.year);
      if (yd !== 0) return yd;
      if (a.branchId === 'Common' && b.branchId !== 'Common') return -1;
      if (b.branchId === 'Common' && a.branchId !== 'Common') return 1;
      return a.branchId.localeCompare(b.branchId) || a.filename.localeCompare(b.filename);
    });
    return out;
  }, [data.papers]);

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
    setHasNavigated(true);
    setRoute(nextRoute);
    setBranchFilters([]);
    setShowElectives(false);
    setSearchLimit(90);
    if (!opts.keepSearch) {
      setQuery('');
      setSearchOpen(Boolean(opts.openSearch));
      setSearchAllBranches(false);
    }
    const nextPath = buildPath(nextRoute);
    if (window.location.pathname + window.location.search !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
    if (opts.scrollTop !== false && window.scrollY > 4) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    const cur = window.location.pathname + window.location.search;
    if (trimmed) {
      const target = `/search?q=${encodeURIComponent(trimmed)}`;
      if (cur !== target) {
        window.history.replaceState(null, '', target);
      }
    } else if (window.location.pathname === '/search') {
      const fallback = buildPath(route);
      if (cur !== fallback) {
        window.history.replaceState(null, '', fallback);
      }
    }
  }, [query, route]);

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
    clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => searchInputRef.current?.focus(), 60);
  }, [route.page, navigate]);

  const captureSearchFlip = useCallback((nextHasQuery) => {
    if (reducedMotion || !searchBarRef.current) return;
    if (window.scrollY > 120) return;
    const rect = searchBarRef.current.getBoundingClientRect();
    searchFlipRef.current = { top: rect.top, key: routePageKey(route), entering: nextHasQuery };
  }, [reducedMotion, route, routePageKey]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (modalPaper) {
          closeModal();
        } else if (query.trim()) {
          captureSearchFlip(false);
          setQuery('');
          setBranchFilters([]);
        } else if (searchOpen) {
          setSearchOpen(false);
        }
      } else if (e.key === '/' && !modalPaper) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          openSearch();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalPaper, closeModal, searchOpen, query, openSearch, captureSearchFlip]);

  const goUpOneLevel = useCallback(() => {
    if (route.page === 'about') { goHome(); return; }
    if (query.trim()) { captureSearchFlip(false); setQuery(''); setSearchOpen(false); setBranchFilters([]); return; }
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
  const deferredQuery = useDeferredValue(query);
  const isSearchPending = hasQuery && deferredQuery.trim() !== query.trim();
  const isAbout = route.page === 'about';
  const activeDept = !isAbout && route.deptId ? getDept(route.deptId) : null;
  const activeBranch = !isAbout && route.branchId ? indexes.branchMap.get(route.branchId) : null;
  const activeBranchMeta = !isAbout && route.branchId ? (activeBranch || BRANCH_META[route.branchId] || null) : null;
  const isHome = !isAbout && !activeDept && !activeBranchMeta;
  const isWide = hasQuery || Boolean(activeBranch && (route.subject || route.inOther || route.viewAll));
  const navActiveHref = isAbout ? '/about' : (hasQuery || searchOpen) ? '/search' : '/';

  const matchedPapers = useMemo(() => {
    const trimmed = deferredQuery.trim();
    if (!trimmed || route.page === 'about') return [];
    const q = trimmed.toLowerCase();
    const requiredSems = new Set();
    const qNoSem = q
      .replace(/\b(?:sem|semester)\s*([0-8])\b/g, (_m, n) => {
        requiredSems.add(Number(n));
        return ' ';
      })
      .replace(/\b([0-8])(?:st|nd|rd|th)?\s*(?:sem|semester)\b/g, (_m, n) => {
        requiredSems.add(Number(n));
        return ' ';
      })
      .replace(/\b(?:sem|semester)\b/g, ' ')
      .trim();
    const qTokens = qNoSem.split(/\s+/).filter(Boolean);
    const deptIds = activeDept ? new Set(activeDept.ids) : null;
    let pool = data.papers;
    if (!searchAllBranches) {
      if (activeBranch) pool = branchPapers(activeBranch.id);
      else if (deptIds) pool = data.papers.filter((p) => deptIds.has(p.branchId));
    }
    if (requiredSems.size === 0 && qTokens.length === 0) {
      return [...pool].sort((a, b) => yearNum(b.year) - yearNum(a.year));
    }
    return pool.filter((p) => {
      if (requiredSems.size > 0 && !requiredSems.has(Number(p.semester))) return false;
      if (qTokens.length === 0) return true;
      const b = indexes.branchMap.get(p.branchId);
      const abbrev = subjectAbbrev(p.subject);
      const hay = `${p.subject} ${abbrev} ${p.title} ${p.courseCode} ${p.branchId} ${b ? b.name : ''} ${p.year} ${p.filename}`.toLowerCase();
      return qTokens.every((tok) => hay.includes(tok));
    }).sort((a, b) => {
      if (qTokens.length === 0) return yearNum(b.year) - yearNum(a.year);
      const score = (p) => {
        const sl = (p.subject || '').toLowerCase();
        const ab = subjectAbbrev(p.subject).toLowerCase();
        if (sl === qNoSem || ab === qNoSem) return 0;
        if (sl.startsWith(qNoSem) || ab.startsWith(qNoSem)) return 1;
        if (sl.includes(qNoSem)) return 2;
        if ((p.courseCode || '').toLowerCase().includes(qNoSem)) return 3;
        return 4;
      };
      return score(a) - score(b) || yearNum(b.year) - yearNum(a.year);
    });
  }, [deferredQuery, route.page, activeDept, activeBranch, searchAllBranches, data.papers, branchPapers, indexes]);

  const savedPapers = useMemo(() => {
    if (!bookmarks.length || !data.loaded) return [];
    return bookmarks.map((id) => indexes.paperMap.get(id)).filter(Boolean);
  }, [bookmarks, data.loaded, indexes]);

  const recentPapers = useMemo(() => {
    if (!recentIds.length || !data.loaded) return [];
    return recentIds.map((id) => indexes.paperMap.get(id)).filter(Boolean);
  }, [recentIds, data.loaded, indexes]);

  const pillItems = useMemo(() => [
    { label: 'Home', href: '/' },
    { label: 'Search', href: '/search' },
    { label: 'About', href: '/about' },
  ], []);

  const handleNavClick = useCallback((item, _idx, e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (item.href === '/about') openAbout();
    else if (item.href === '/search') openSearch();
    else goHome();
  }, [openAbout, openSearch, goHome]);

  const toggleBranchFilter = (b) => {
    if (b === 'all') setBranchFilters([]);
    else setBranchFilters((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const renderCardFrame = (key, children, intensity = 0.08, size = 220, borderGlow = 0.32, extraClass = '') => {
    const cls = extraClass ? `rb-spot-card ${extraClass}` : 'rb-spot-card';
    if (!useDesktopFx) {
      return <div key={key} className={cls}>{children}</div>;
    }
    return (
      <SpotlightCard key={key} className={cls} spotlightColor={spotColor} intensity={intensity} spotlightSize={size} borderGlow={borderGlow} proximity={0} theme={theme} flare={false}>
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
        edgeSensitivity={54}
        glowColor={isLight ? '210 100% 40%' : '232 95% 75%'}
        backgroundColor={isLight ? '#ffffff' : '#111214'}
        borderRadius={16}
        glowRadius={10}
        glowIntensity={isLight ? 0.06 : 0.11}
        coneSpread={16}
        animated={false}
        colors={isLight ? ['#0066cc', '#0071e3', '#0066cc'] : ['#828fff', '#5e6ad2', '#828fff']}
        fillOpacity={isLight ? 0.02 : 0.04}
      >
        {children}
      </BorderGlow>
    );
  };

  const renderPaperCards = (list, opts = {}) => {
    const qHighlight = hasQuery ? deferredQuery.trim() : '';
    const highlightOwn = Boolean(opts.highlightOwn && activeBranch);
    const renderOne = (p) => {
      const href = encodePath(p.path);
      const isOwn = activeBranch && p.branchId === activeBranch.id;
      const isSaved = bookmarksSet.has(p.id);
      const subText = isRedundantTitle(p.title, p.subject) ? '' : p.title;
      const showCode = Boolean(p.courseCode) && !subText.toUpperCase().includes(p.courseCode.toUpperCase());
      const sizeStr = formatBytes(p.sizeBytes);
      return renderCardFrame(
        p.id,
        <div className="paper-inner">
          <div>
            <div className="paper-top">
              <span className={`paper-branch ${isOwn ? 'is-own' : ''}`} translate="no">
                {p.branchId}
                {highlightOwn && isOwn ? <span className="own-tag">Your branch</span> : null}
              </span>
              <span className="paper-top-right">
                <span>{semShort(p.semester)} · {p.year}</span>
                <button
                  type="button"
                  className={`bookmark-btn${isSaved ? ' is-saved' : ''}`}
                  aria-label={isSaved ? 'Remove bookmark' : 'Save paper'}
                  aria-pressed={isSaved}
                  title={isSaved ? 'Saved' : 'Save paper'}
                  onClick={() => toggleBookmark(p.id)}
                >
                  <BookmarkIcon filled={isSaved} />
                </button>
              </span>
            </div>
            <div className="paper-title">{qHighlight ? highlightMatch(p.subject, qHighlight) : p.subject}</div>
            {subText ? <div className="paper-subline">{qHighlight ? highlightMatch(subText, qHighlight) : subText}</div> : null}
            {showCode ? <div className="paper-code" translate="no">{qHighlight ? highlightMatch(p.courseCode, qHighlight) : p.courseCode}</div> : null}
          </div>
          <div className="paper-actions">
            <button className="btn-secondary" type="button" onClick={() => openModal(p)}>Preview</button>
            <a
              className={useDesktopFx ? 'btn-download-desktop' : 'btn-download-mobile'}
              href={href}
              download={p.filename}
              aria-label={`Download PDF (${sizeStr})`}
              onClick={() => recordRecent(p)}
            >
              <span>Download</span>
              {sizeStr ? <span className="btn-dl-size">· {sizeStr}</span> : null}
            </a>
          </div>
        </div>,
        0.08,
        220,
        0.32,
        highlightOwn && isOwn ? 'is-own-card' : ''
      );
    };

    if (opts.groupByYear && list.length > 0) {
      const groups = new Map();
      for (const p of list) {
        const y = p.year || 'Unknown';
        if (!groups.has(y)) groups.set(y, []);
        groups.get(y).push(p);
      }
      const sortedYears = [...groups.keys()].sort((a, b) => yearNum(b) - yearNum(a));
      return (
        <div className="year-groups">
          {sortedYears.map((yr) => {
            const gList = groups.get(yr);
            return (
              <section key={yr} className="year-group" aria-label={`Year ${yr}`}>
                <h3 className="year-group-head">
                  <span className="year-group-label">{yr}</span>
                  <span className="crumb-mono">{gList.length} paper{gList.length === 1 ? '' : 's'}</span>
                </h3>
                <div className="papers-grid">{gList.map(renderOne)}</div>
              </section>
            );
          })}
        </div>
      );
    }

    return <div className="papers-grid">{list.map(renderOne)}</div>;
  };

  const renderFilterPills = (rawList) => {
    const branches = [...new Set(rawList.map((p) => p.branchId))].sort((a, b) => {
      if (activeBranch) {
        if (a === activeBranch.id) return -1;
        if (b === activeBranch.id) return 1;
      }
      if (a === 'Common') return -1;
      if (b === 'Common') return 1;
      return a.localeCompare(b);
    });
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
  if (activeBranch) {
    const isFYRoute = route.sem === 1 || route.sem === 2;
    if (route.sem === null) {
      const sems = branchSemesters(activeBranch.id);
      headerTitle = activeBranch.name;
      headerSub = `${sems.length} semester folder${sems.length === 1 ? '' : 's'}`;
    } else if (isFYRoute) {
      const fyAll = getFirstYearAllPapers(activeBranch.id, route.sem);
      if (route.subject) {
        headerTitle = route.subject;
        headerSub = `${activeBranch.shortCode} · ${semLabel(route.sem)} (all branches)`;
      } else if (route.viewAll) {
        headerTitle = `All ${semShort(route.sem)} Papers`;
        headerSub = `${activeBranch.shortCode} · ${fyAll.length} papers across all branches`;
      } else {
        headerTitle = semLabel(route.sem);
        headerSub = `${activeBranch.shortCode} · ${fyAll.length} papers across all branches`;
      }
    } else if (route.subject) {
      headerTitle = route.subject;
      headerSub = route.inOther ? `Other branches · Same syllabus (${semLabel(route.sem)})` : `${activeBranch.shortCode} · ${semLabel(route.sem)}`;
    } else if (route.inOther && !route.viewAll) {
      headerTitle = 'Common & Other Branch Papers';
      headerSub = `${activeBranch.shortCode} · ${semLabel(route.sem)}`;
    } else if (route.viewAll) {
      headerTitle = route.inOther ? `All Shared Papers · ${semShort(route.sem)}` : `All ${activeBranch.id} Papers · ${semShort(route.sem)}`;
      headerSub = `${activeBranch.shortCode} · ${semLabel(route.sem)}`;
    } else {
      headerTitle = semLabel(route.sem);
      const cnt = branchPapers(activeBranch.id).filter((p) => p.semester === route.sem).length;
      headerSub = cnt > 0
        ? `${activeBranch.shortCode} · ${cnt} branch paper${cnt === 1 ? '' : 's'}`
        : `${activeBranch.shortCode} · ${getOtherPapers(activeBranch.id, route.sem).length} shared first-year papers`;
    }
  } else if (activeBranchMeta) {
    const isFYRoute = route.sem === 1 || route.sem === 2;
    if (route.sem === null) {
      headerTitle = activeBranchMeta.name;
      headerSub = null;
    } else if (isFYRoute) {
      if (route.subject) {
        headerTitle = route.subject;
        headerSub = `${activeBranchMeta.shortCode} · ${semLabel(route.sem)} (all branches)`;
      } else if (route.viewAll) {
        headerTitle = `All ${semShort(route.sem)} Papers`;
        headerSub = `${activeBranchMeta.shortCode} · ${semLabel(route.sem)}`;
      } else {
        headerTitle = semLabel(route.sem);
        headerSub = `${activeBranchMeta.shortCode} · all branches`;
      }
    } else if (route.subject) {
      headerTitle = route.subject;
      headerSub = route.inOther ? `Other branches · Same syllabus (${semLabel(route.sem)})` : `${activeBranchMeta.shortCode} · ${semLabel(route.sem)}`;
    } else if (route.inOther && !route.viewAll) {
      headerTitle = 'Common & Other Branch Papers';
      headerSub = `${activeBranchMeta.shortCode} · ${semLabel(route.sem)}`;
    } else if (route.viewAll) {
      headerTitle = route.inOther ? `All Shared Papers · ${semShort(route.sem)}` : `All ${activeBranchMeta.id} Papers · ${semShort(route.sem)}`;
      headerSub = `${activeBranchMeta.shortCode} · ${semLabel(route.sem)}`;
    } else {
      headerTitle = semLabel(route.sem);
      headerSub = activeBranchMeta.shortCode;
    }
  } else if (activeDept) {
    headerTitle = activeDept.title;
    headerSub = 'Choose a branch';
  }

  let bodyContent = null;
  if (data.error) {
    bodyContent = (
      <div className="empty-box" role="alert">
        <p style={{ marginBottom: 12 }}>{data.error}</p>
        <button type="button" className="btn-secondary" onClick={retryLoadPapers}>Retry</button>
      </div>
    );
  } else if (isAbout) {
    bodyContent = (
      <div className="about-wrap">
        <button type="button" className="back-btn" onClick={goHome}><BackIcon /><span>Back to home</span></button>
        <article className="about-shell">
          <div className="about-eyebrow">
            <span className="brand-seal is-sm">
              <ExamShelfMark size={28} />
            </span>
            <span>Unofficial Student Archive</span>
          </div>
          <FitHeading className="about-title" mode="about">Past papers. Brighter prep.</FitHeading>
          <p className="about-para">
            ExamShelf is an independent, student-built archive of previous year B.Tech question papers for students of J.C. Bose University, Faridabad — fast, organized, and free of logins or ads. Browse by department, branch, semester folder, and subject, with direct browser preview and downloads.
          </p>
          <div className="about-facts">
            <div><strong>13</strong><span>B.Tech branches</span></div>
            <div><strong>Sem 1-8</strong><span>Folder layout</span></div>
            <div>
              <strong>{renderFormattedNumber(data.papers.length || cachedTotals?.total || 1740)}</strong>
              <span>Hosted PDFs</span>
            </div>
          </div>
          <div className="about-install-row">
            <div className="about-install-copy">
              <strong>Add to home screen</strong>
              <span>
                {isInstalled
                  ? 'Installed for quick full-screen access. Viewed PDFs stay cached offline.'
                  : installPrompt
                    ? 'Pin ExamShelf to your phone home screen for one-tap access and offline PDFs.'
                    : 'iPhone: Share → Add to Home Screen · Android: ⋮ → Install app. Viewed PDFs stay cached offline.'}
              </span>
            </div>
            {isInstalled ? (
              <span className="about-installed-pill">Pinned</span>
            ) : installPrompt ? (
              <button type="button" className="about-install-btn" onClick={handleInstallApp}>Install app</button>
            ) : null}
          </div>
          <div className="about-disclaimer" role="note">
            <strong>Disclaimer</strong>
            <p>
              Unofficial student-run archive — not affiliated with J.C. Bose University, YMCA. Papers are shared for study and removed promptly on request.
            </p>
          </div>
          <div className="about-signoff">
            <div className="about-credit-group">
              <span className="about-credit">Made by <strong>Pushkar Kataria</strong></span>
              <span className="about-role">Robotics &amp; AI · 3rd Year (2028 Batch)</span>
            </div>
            <span className="crumb-mono" translate="no">Faridabad</span>
          </div>
        </article>
      </div>
    );
  } else if (hasQuery) {
    const { items, node } = renderFilterPills(matchedPapers);
    const visible = items.slice(0, searchLimit);
    bodyContent = (
      <>
        <div className={node ? 'toolbar' : 'toolbar is-compact'}>
          {node ? <div className="toolbar-left">{node}</div> : null}
          <span className="crumb-mono" aria-live="polite">
            {isSearchPending && items.length === 0 ? 'Searching…' : `${items.length} match${items.length === 1 ? '' : 'es'}`}
          </span>
        </div>
        {items.length === 0 ? (
          isSearchPending ? (
            <div className="empty-box" aria-hidden="true" style={{ opacity: 0.45 }}>Searching papers…</div>
          ) : (
            <div className="empty-box">No papers matched &ldquo;{query.trim()}&rdquo;</div>
          )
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
      const folderTint = dept ? dept.folderColor : '#5e6ad2';
      bodyContent = (
        <div className="sem-grid">
          {sems.map((s) => {
            const isFY = activeBranch.id !== 'Common' && (s === 1 || s === 2);
            const ownSem = branchPapers(activeBranch.id).filter((p) => p.semester === s);
            const otherSem = isFY ? [] : getOtherPapers(activeBranch.id, s);
            const srcList = isFY ? getFirstYearAllPapers(activeBranch.id, s) : (ownSem.length ? ownSem : otherSem);
            const subjCounts = new Map();
            for (const p of srcList) {
              const nm = p.mappedSubject || p.subject;
              subjCounts.set(nm, (subjCounts.get(nm) || 0) + 1);
            }
            const subjNames = [...subjCounts.keys()].sort((a, b) => subjCounts.get(b) - subjCounts.get(a) || a.localeCompare(b));
            const seenAbbr = new Set();
            const docItems = [];
            for (const title of subjNames) {
              const label = folderDocLabel(title);
              if (seenAbbr.has(label)) continue;
              seenAbbr.add(label);
              docItems.push({
                title: label,
                description: title.length > 22 ? `${title.slice(0, 20)}…` : title,
              });
              if (docItems.length === 3) break;
            }
            const openSem = () => navigate({ ...route, sem: s, inOther: false, viewAll: false, subject: null });
            const scheduleFolderDwell = (e) => {
              if (!useDesktopFx || e.pointerType === 'touch') return;
              clearTimeout(folderHoverTimerRef.current);
              folderAnchorRef.current = { x: e.clientX, y: e.clientY, sem: s };
              folderHoverTimerRef.current = setTimeout(() => {
                setHoveredSem(s);
              }, 240);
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
                    speed={0.85}
                    color={folderTint}
                    paperColor={isLight ? '#ffffff' : '#f4f6fa'}
                    tabPosition="left"
                    size={isTiny ? 0.36 : isCompact ? 0.42 : 0.78}
                    open={useDesktopFx && hoveredSem === s}
                    openOn="click"
                    draggable={false}
                    zoomOnClick={false}
                    peek={false}
                    intro={false}
                    tilt={0}
                    bounce={0}
                    closeOnOutsideClick={false}
                    decorative={true}
                    theme={theme}
                    onItemClick={openSem}
                  />
                </div>
                <div className="sem-meta-block">
                  <div className="sem-title">{semLabel(s)}</div>
                  <div className="sem-sub">
                    {isFY
                      ? `${subjNames.length} subject${subjNames.length === 1 ? '' : 's'} · ${srcList.length} paper${srcList.length === 1 ? '' : 's'}`
                      : ownSem.length > 0
                      ? `${subjNames.length} subject${subjNames.length === 1 ? '' : 's'} · ${ownSem.length} paper${ownSem.length === 1 ? '' : 's'}`
                      : `${subjNames.length} shared subject${subjNames.length === 1 ? '' : 's'} · ${otherSem.length} paper${otherSem.length === 1 ? '' : 's'}`}
                  </div>
                  {isFY ? (
                    <div className="sem-foot">
                      {ownSem.length > 0
                        ? `All branches · ${ownSem.length} ${activeBranch.id} first`
                        : 'All branches included'}
                    </div>
                  ) : otherSem.length > 0 && ownSem.length > 0 ? (
                    <div className="sem-foot">+{otherSem.length} shared branch papers</div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      );
    } else if (activeBranch.id !== 'Common' && (route.sem === 1 || route.sem === 2)) {
      const fyAll = getFirstYearAllPapers(activeBranch.id, route.sem);
      const fyBySubj = new Map();
      for (const p of fyAll) {
        const sub = p.mappedSubject || p.subject;
        if (!fyBySubj.has(sub)) fyBySubj.set(sub, []);
        fyBySubj.get(sub).push(p);
      }
      const fySubjects = [...fyBySubj.keys()].sort((a, b) => {
        const aOwn = fyBySubj.get(a).some((p) => p.branchId === activeBranch.id) ? 0 : 1;
        const bOwn = fyBySubj.get(b).some((p) => p.branchId === activeBranch.id) ? 0 : 1;
        if (aOwn !== bOwn) return aOwn - bOwn;
        return fyBySubj.get(b).length - fyBySubj.get(a).length || a.localeCompare(b);
      });
      const ownTotal = fyAll.filter((p) => p.branchId === activeBranch.id).length;

      const fyNote = (countOwn) => (
        <div className="fy-note" role="note">
          <span className="fy-note-dot" aria-hidden="true" />
          <span>
            1st year syllabus is common across branches —{' '}
            {countOwn > 0 ? (
              <><strong>{activeBranch.id}</strong> papers appear first (highlighted), and you can solve other branches&apos; papers too.</>
            ) : (
              <>showing papers from all branches so you can practice freely.</>
            )}
          </span>
        </div>
      );

      if (!route.subject && !route.viewAll) {
        bodyContent = (
          <div className="sections-stack">
            {fyNote(ownTotal)}
            <section className="subject-group">
              <div className="section-head">
                <div className="section-heading">
                  <h2 className="section-title">{semLabel(route.sem)} subjects</h2>
                  <span className="section-meta">{fySubjects.length} subjects · all branches</span>
                </div>
                <button type="button" className="section-link" onClick={() => navigate({ ...route, inOther: false, viewAll: true, subject: null })}>
                  <span>View all ({fyAll.length})</span> <ArrowIcon />
                </button>
              </div>
              <div className="subject-grid">
                {fySubjects.map((subj) => {
                  const list = fyBySubj.get(subj);
                  const ownInSubj = list.filter((p) => p.branchId === activeBranch.id).length;
                  const topLabel = ownInSubj > 0 ? `${activeBranch.id} · ${ownInSubj} first` : 'All branches';
                  const metaLine = ownInSubj > 0 && list.length > ownInSubj
                    ? `+${list.length - ownInSubj} other branches · ${yearSummary(list)}`
                    : yearSummary(list);
                  const cardInner = (
                    <button type="button" className="subject-tile" onClick={() => navigate({ ...route, inOther: false, viewAll: false, subject: subj })}>
                      <div className="subject-tile-top">
                        <span className={`subject-code ${ownInSubj > 0 ? '' : 'is-shared'}`} translate="no">{topLabel}</span>
                        <span className="subject-count">{list.length} paper{list.length === 1 ? '' : 's'}</span>
                      </div>
                      <div className="subject-tile-title">{subj}</div>
                      <div className="subject-tile-foot">
                        <span className="subject-tile-meta">{metaLine}</span>
                        <span className="arrow-icon"><ArrowIcon /></span>
                      </div>
                    </button>
                  );
                  return renderCardFrame(`fy-${subj}`, cardInner, 0.06, 200, 0.24, ownInSubj > 0 ? 'is-own-card' : '');
                })}
              </div>
            </section>
          </div>
        );
      } else {
        const rawList = route.subject ? [...(fyBySubj.get(route.subject) || [])] : [...fyAll];
        const ownInList = rawList.filter((p) => p.branchId === activeBranch.id).length;
        const { items, node } = renderFilterPills(rawList);
        bodyContent = (
          <>
            {fyNote(ownInList)}
            <div className="toolbar">
              <div className="toolbar-left">{node}</div>
              <span className="crumb-mono">{items.length} paper{items.length === 1 ? '' : 's'}</span>
            </div>
            {!route.subject && fySubjects.length > 1 ? (
              <div className="subject-pills">
                <button type="button" className="subj-pill active" onClick={() => navigate({ ...route, subject: null, viewAll: true, inOther: false })}>All</button>
                {fySubjects.map((s) => (
                  <button key={s} type="button" className="subj-pill" onClick={() => navigate({ ...route, subject: s, viewAll: false, inOther: false })}>
                    <span>{s}</span>
                    <span className="crumb-mono">{fyBySubj.get(s).length}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {items.length ? renderPaperCards(items, { highlightOwn: true, groupByYear: true }) : <div className="empty-box">No papers match this filter</div>}
          </>
        );
      }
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
          return renderCardFrame(`${scope}-${subj}`, cardInner, 0.06, 200, 0.24);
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
          ? (route.subject ? [...(otherBySubj.get(route.subject) || [])] : [...other]).sort((a, b) => yearNum(b.year) - yearNum(a.year))
          : (route.subject ? [...(coreBySubj.get(route.subject) || [])] : [...own]).sort((a, b) => a.subject.localeCompare(b.subject) || yearNum(b.year) - yearNum(a.year));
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
            {items.length ? renderPaperCards(items, { groupByYear: true }) : <div className="empty-box">No papers match this filter</div>}
          </>
        );
      }
    }
  } else if (!data.loaded && (activeDept || activeBranchMeta || hasQuery)) {
    const renderPaperSkeletons = (count) => (
      <div className="papers-grid" aria-busy="true" aria-label="Loading papers">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="sk-card sk-paper" aria-hidden="true">
            <div className="sk-row">
              <span className="sk-block sk-chip" />
              <span className="sk-block sk-meta" />
            </div>
            <span className="sk-block sk-title" />
            <span className="sk-block sk-sub" />
            <div className="sk-spacer" />
            <span className="sk-block sk-file" />
            <div className="sk-actions">
              <span className="sk-block sk-btn" />
              <span className="sk-block sk-btn" />
            </div>
          </div>
        ))}
      </div>
    );
    if (hasQuery || (activeBranchMeta && (route.subject || route.viewAll))) {
      bodyContent = renderPaperSkeletons(6);
    } else if (activeBranchMeta && route.sem === null) {
      bodyContent = (
        <div className="sem-grid" aria-busy="true" aria-label="Loading semester folders">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="sem-item sk-sem" aria-hidden="true">
              <div className="sem-folder-wrap">
                <span className="sk-block sk-folder" />
              </div>
              <div className="sem-meta-block sk-sem-meta">
                <span className="sk-block sk-sem-title" />
                <span className="sk-block sk-sem-sub" />
              </div>
            </div>
          ))}
        </div>
      );
    } else if (activeBranchMeta) {
      bodyContent = (
        <div className="subject-grid" aria-busy="true" aria-label="Loading subjects">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="sk-card sk-subject" aria-hidden="true">
              <span className="sk-block sk-title" />
              <span className="sk-block sk-sub" />
              <div className="sk-spacer" />
              <div className="sk-row">
                <span className="sk-block sk-meta" />
                <span className="sk-block sk-chip" />
              </div>
            </div>
          ))}
        </div>
      );
    } else {
      bodyContent = (
        <div className="branches-grid" data-count={activeDept.ids.length} aria-busy="true" aria-label="Loading branches">
          {activeDept.ids.map((id) => (
            <div key={id} className="sk-card sk-branch" aria-hidden="true">
              <div className="sk-row">
                <span className="sk-block sk-chip" />
                <span className="sk-block sk-meta" />
              </div>
              <span className="sk-block sk-title" />
              <span className="sk-block sk-sub" />
              <div className="sk-spacer" />
              <span className="sk-block sk-meta" />
            </div>
          ))}
        </div>
      );
    }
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
                <span className="chip is-accent" translate="no">{b.id === 'ME-Hindi' ? 'ME-Hindi' : b.shortCode}</span>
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
      <>
        {showSaved && savedPapers.length > 0 ? (
          <section className="saved-section" aria-label="Saved papers">
            <div className="section-head">
              <div className="section-heading">
                <h2 className="section-title">Saved papers</h2>
                <span className="section-meta">{savedPapers.length} bookmarked</span>
              </div>
              <button type="button" className="section-link" onClick={() => setShowSaved(false)}>Hide</button>
            </div>
            {renderPaperCards(savedPapers)}
          </section>
        ) : null}
        <div className="bento-grid">
          {DEPARTMENTS.map((dept, idx) => {
            const branchIds = dept.ids;
            const liveTotal = data.loaded
              ? indexes.deptTotals[dept.id]
              : cachedTotals?.byDept?.[dept.id];
            const num = String(idx + 1).padStart(2, '0');
            return (
              <div key={dept.id} className="bento-slot">
                {renderGlowCard(
                  dept.id,
                  <button type="button" className="bento-btn" onClick={() => navigate({ page: 'home', deptId: dept.id, branchId: null, sem: null, inOther: false, viewAll: false, subject: null })}>
                    <div className="bento-top">
                      <span className="bento-index" aria-hidden="true">{num}</span>
                      <span className="bento-mono">
                        {branchIds.length} branch{branchIds.length === 1 ? '' : 'es'}
                        <span className="bento-dot" aria-hidden="true">·</span>
                        {typeof liveTotal === 'number'
                          ? `${liveTotal} ${liveTotal === 1 ? 'paper' : 'papers'}`
                          : <span className="sk-block sk-inline-num" aria-hidden="true" />}
                      </span>
                    </div>
                    <div className="bento-body">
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
        <ExamCountdownWidget />
        {!data.loaded && recentIds.length > 0 ? (
          <section className="recent-section" aria-label="Loading recently opened papers" aria-busy="true">
            <div className="section-head">
              <div className="section-heading">
                <h2 className="section-title">Recently opened</h2>
                <span className="sk-block sk-inline-num" aria-hidden="true" />
              </div>
            </div>
            <div className="papers-grid">
              {Array.from({ length: Math.min(recentIds.length, 6) }).map((_, i) => (
                <div key={i} className="sk-card sk-paper" aria-hidden="true">
                  <div className="sk-row">
                    <span className="sk-block sk-chip" />
                    <span className="sk-block sk-meta" />
                  </div>
                  <span className="sk-block sk-title" />
                  <span className="sk-block sk-sub" />
                  <div className="sk-spacer" />
                  <span className="sk-block sk-file" />
                  <div className="sk-actions">
                    <span className="sk-block sk-btn" />
                    <span className="sk-block sk-btn" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : recentPapers.length > 0 ? (
          <section className="recent-section" aria-label="Recently opened papers">
            <div className="section-head">
              <div className="section-heading">
                <h2 className="section-title">Recently opened</h2>
                <span className="section-meta">
                  {recentPapers.length} paper{recentPapers.length === 1 ? '' : 's'}
                  {(() => {
                    const offCount = recentPapers.filter((p) => cachedPdfPaths.has(encodePath(p.path))).length;
                    return offCount > 0 ? ` · ${offCount} offline` : '';
                  })()}
                </span>
              </div>
              <button type="button" className="section-link" onClick={() => setRecentIds([])}>Clear</button>
            </div>
            {renderPaperCards(recentPapers.slice(0, 6))}
          </section>
        ) : null}
      </>
    );
  }

  const pageKey = routePageKey(route);
  const bodyKey = `${route.inOther ? 1 : 0}|${route.viewAll ? 1 : 0}|${hasQuery ? 'q' : 'b'}`;

  useLayoutEffect(() => {
    const flip = searchFlipRef.current;
    if (!flip) return undefined;
    searchFlipRef.current = null;
    if (reducedMotion || flip.key !== pageKey) return undefined;
    const bar = searchBarRef.current;
    if (!bar || typeof bar.animate !== 'function') return undefined;

    const nextTop = bar.getBoundingClientRect().top;
    const dy = flip.top - nextTop;
    if (Math.abs(dy) < 4) return undefined;

    try { activeSearchAnimRef.current?.cancel(); } catch {}
    try { activeBodyAnimRef.current?.cancel(); } catch {}

    bar.style.willChange = 'transform';
    const barAnim = bar.animate(
      [
        { transform: `translate3d(0, ${dy.toFixed(1)}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: flip.entering ? 360 : 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }
    );
    activeSearchAnimRef.current = barAnim;
    const clearBar = () => {
      if (activeSearchAnimRef.current === barAnim) {
        activeSearchAnimRef.current = null;
        bar.style.willChange = '';
      }
    };
    barAnim.onfinish = clearBar;
    barAnim.oncancel = clearBar;

    const bodyEl = bodyStageRef.current;
    if (bodyEl && typeof bodyEl.animate === 'function') {
      const startY = flip.entering ? dy : Math.max(dy * 0.35, -56);
      bodyEl.style.willChange = 'transform, opacity';
      const bodyAnim = bodyEl.animate(
        [
          { opacity: 0.04, transform: `translate3d(0, ${startY.toFixed(1)}px, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: flip.entering ? 360 : 320,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }
      );
      activeBodyAnimRef.current = bodyAnim;
      const clearBody = () => {
        if (activeBodyAnimRef.current === bodyAnim) {
          activeBodyAnimRef.current = null;
          bodyEl.style.willChange = '';
        }
      };
      bodyAnim.onfinish = clearBody;
      bodyAnim.oncancel = clearBody;
    }
    return undefined;
  }, [hasQuery, pageKey, reducedMotion]);

  useEffect(() => {
    const CANONICAL_ORIGIN = 'https://ymca-pyq.pages.dev';
    let title = 'YMCA PYQs — B.Tech Previous Year Question Papers | ExamShelf';
    let description = 'Browse, preview, and download YMCA PYQs — B.Tech previous year question papers for J.C. Bose University of Science & Technology, YMCA Faridabad. Unofficial student-run archive covering CSE, IT, ECE, ENC, IoT, ELX, EE, EIC, ME, RAI, Civil & Environmental across Semesters 1–8.';
    let canonicalPath = '/';
    let robots = 'index, follow';

    if (isAbout) {
      title = 'About & Disclaimer — YMCA PYQs | ExamShelf';
      description = 'About ExamShelf, an unofficial student-run archive of YMCA B.Tech previous year question papers (PYQs) for J.C. Bose University, Faridabad.';
      canonicalPath = '/about';
    } else if (hasQuery) {
      title = `Search "${query.trim()}" — YMCA PYQs | ExamShelf`;
      description = `Search YMCA B.Tech previous year question papers (PYQs) matching "${query.trim()}" on ExamShelf.`;
      canonicalPath = `/search?q=${encodeURIComponent(query.trim())}`;
      robots = 'noindex, follow';
    } else if (activeBranchMeta && route.sem !== null) {
      canonicalPath = buildPath(route);
      if (route.subject) {
        title = `${route.subject} (${activeBranchMeta.shortCode} ${semShort(route.sem)}) — YMCA PYQ | ExamShelf`;
        description = `Download and preview ${route.subject} previous year question papers (PYQs) for ${activeBranchMeta.name} ${semShort(route.sem)} at J.C. Bose University, YMCA Faridabad.`;
      } else {
        title = `${activeBranchMeta.name} ${semShort(route.sem)} — YMCA PYQs | ExamShelf`;
        description = `Browse all ${activeBranchMeta.name} ${semShort(route.sem)} B.Tech previous year question papers (PYQs) for J.C. Bose University, YMCA Faridabad.`;
      }
    } else if (activeBranchMeta) {
      canonicalPath = buildPath(route);
      title = `${activeBranchMeta.name} — YMCA PYQs | ExamShelf`;
      description = `Semester-wise ${activeBranchMeta.name} B.Tech previous year question papers (PYQs) for J.C. Bose University, YMCA Faridabad.`;
    } else if (activeDept) {
      canonicalPath = buildPath(route);
      title = `${activeDept.title} — YMCA PYQs | ExamShelf`;
      description = `Browse ${activeDept.title} (${activeDept.description}) B.Tech previous year question papers (PYQs) for J.C. Bose University, YMCA Faridabad.`;
    }

    document.title = title;
    const setMeta = (selector, attr, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    const canonicalUrl = `${CANONICAL_ORIGIN}${canonicalPath}`;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[name="robots"]', 'content', robots);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', canonicalUrl);
  }, [isAbout, hasQuery, query, activeBranchMeta, activeDept, route]);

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

  const showSearchBar = isHome || searchOpen || hasQuery;

  const pageHeaderNode = !isAbout ? (
    <section className={`page-header${isHome ? ' is-home' : ''}${hasQuery ? ' is-searching' : ''}`}>
      <div
        className={`header-collapse${!reducedMotion && hasNavigated ? ' is-animated' : ''}${hasQuery ? ' is-collapsed' : ''}`}
        aria-hidden={hasQuery || undefined}
        inert={hasQuery}
      >
        <div className="header-collapse-inner">
          {!isHome ? (
            <div className="crumb-row">
              <div className="crumb-left">
                <button type="button" className="back-btn" onClick={goUpOneLevel}><BackIcon /><span>Back</span></button>
                <nav className="crumb-trail" aria-label="Breadcrumb">
                  <span className="crumb-item">
                    <button type="button" className="crumb-link" onClick={goHome}>Home</button>
                    <span className="crumb-sep" aria-hidden="true">/</span>
                  </span>
                  {activeDept ? (
                    <span className="crumb-item">
                      {activeBranchMeta ? (
                        <>
                          <button type="button" className="crumb-link" onClick={() => navigate({ page: 'home', deptId: activeDept.id, branchId: null, sem: null, inOther: false, viewAll: false, subject: null })}>{activeDept.title}</button>
                          <span className="crumb-sep" aria-hidden="true">/</span>
                        </>
                      ) : <span className="crumb-current" aria-current="page">{activeDept.title}</span>}
                    </span>
                  ) : null}
                  {activeBranchMeta ? (
                    <span className="crumb-item">
                      {route.sem !== null ? (
                        <>
                          <button type="button" className="crumb-link" onClick={() => navigate({ ...route, sem: null, inOther: false, viewAll: false, subject: null })}>{activeBranchMeta.shortCode}</button>
                          <span className="crumb-sep" aria-hidden="true">/</span>
                        </>
                      ) : <span className="crumb-current" aria-current="page">{activeBranchMeta.shortCode}</span>}
                    </span>
                  ) : null}
                  {activeBranchMeta && route.sem !== null ? (
                    (route.subject || route.inOther || route.viewAll) ? (
                      <>
                        <span className="crumb-item">
                          <button type="button" className="crumb-link" onClick={() => navigate({ ...route, inOther: false, viewAll: false, subject: null })}>{semShort(route.sem)}</button>
                          <span className="crumb-sep" aria-hidden="true">/</span>
                        </span>
                        <span className="crumb-item">
                          <span className="crumb-current" aria-current="page">{route.subject || (route.viewAll ? 'All papers' : 'Shared papers')}</span>
                        </span>
                      </>
                    ) : (
                      <span className="crumb-item">
                        <span className="crumb-current" aria-current="page">{semShort(route.sem)}</span>
                      </span>
                    )
                  ) : null}
                </nav>
              </div>
            </div>
          ) : null}

          <div className="masthead-row">
            <div>
              {isHome ? <div className="masthead-eyebrow">Unofficial · Student-built for J.C. Bose University</div> : null}
              {isHome ? (
                <h1 className="masthead-title is-home is-font-nugget">
                  {reducedMotion ? (
                    'B.Tech Question Papers'
                  ) : (
                    <TextType
                      text={HERO_PHRASES}
                      as="span"
                      typingSpeed={40}
                      deletingSpeed={24}
                      deleteMode="backspace"
                      pauseDuration={1900}
                      initialDelay={0}
                      loop={true}
                      showCursor={true}
                      cursorStyle="bar"
                      cursorColor={accent}
                      cursorGlide={true}
                      cursorBlinkDuration={0.52}
                      typeEffect="none"
                      paused={hasQuery}
                    />
                  )}
                </h1>
              ) : (
                <FitHeading className="masthead-title">{headerTitle}</FitHeading>
              )}
              <p className="masthead-sub">
                {headerSub === null
                  ? <span className="sk-block sk-header-sub" aria-label="Loading details" />
                  : headerSub}
              </p>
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
                          <strong>{renderFormattedNumber(paperTotal)}</strong>
                        ) : (
                          <Counter
                            value={paperTotal}
                            duration={0.32}
                            bounce={0}
                            stagger={0.015}
                            motionBlur={false}
                            fade={0.08}
                            intro={false}
                            fontSize={isCompact ? 32 : isTabletOrMobile ? 34 : 36}
                            fontWeight={400}
                            gap={1.5}
                            padding={0}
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
                    intensity={0.025}
                    spotlightSize={160}
                    borderGlow={0.1}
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
        </div>
      </div>

      <div
        className={`search-collapse${showSearchBar ? ' is-open' : ''}${isHome ? ' is-home' : ''}`}
        aria-hidden={!showSearchBar || undefined}
        inert={!showSearchBar}
      >
        <div className="search-collapse-inner">
          <div ref={searchBarRef} className="search-row">
            <div className="search-wrap">
              <span className="search-icon"><SearchIcon /></span>
              <label htmlFor="searchInput" className="sr-only">Search question papers</label>
              <input
                id="searchInput"
                ref={searchInputRef}
                className="search-input"
                type="search"
                value={query}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  const nextHas = Boolean(nextVal.trim()) && route.page !== 'about';
                  if (nextHas !== hasQuery) {
                    captureSearchFlip(nextHas);
                    setHasNavigated(true);
                  }
                  setQuery(nextVal);
                  setSearchLimit(90);
                  setBranchFilters([]);
                }}
                onBlur={(e) => {
                  if (!query.trim() && e.relatedTarget && !e.currentTarget.closest('.search-row')?.contains(e.relatedTarget)) {
                    setSearchOpen(false);
                  }
                }}
                placeholder={isTiny ? 'Search papers or codes' : 'Search papers, codes, or branches'}
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button type="button" className="search-clear" onClick={() => { captureSearchFlip(false); setHasNavigated(true); setQuery(''); setBranchFilters([]); searchInputRef.current?.focus(); }}>
                  Clear <span className="clear-esc">Esc</span>
                </button>
              ) : (
                <kbd className="kbd-hint">/</kbd>
              )}
            </div>
            {isHome && (data.loaded ? savedPapers.length > 0 : bookmarks.length > 0) && !hasQuery ? (
              <button
                type="button"
                className={`saved-toggle${showSaved ? ' active' : ''}`}
                aria-pressed={showSaved}
                onClick={() => setShowSaved((prev) => !prev)}
              >
                <BookmarkIcon filled={showSaved} />
                <span>Saved ({data.loaded ? savedPapers.length : bookmarks.length})</span>
              </button>
            ) : null}
            {activeBranch || activeDept ? (
              <div className="scope-switch" role="group" aria-label="Search scope">
                <button type="button" className={`scope-btn ${!searchAllBranches ? 'active' : ''}`} onClick={() => setSearchAllBranches(false)}>In {activeBranch ? activeBranch.id : activeDept.title}</button>
                <button type="button" className={`scope-btn ${searchAllBranches ? 'active' : ''}`} onClick={() => setSearchAllBranches(true)}>All departments</button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  ) : null;

  const pageBodyNode = (
    <div ref={bodyStageRef} key={bodyKey} className={`body-stage${!reducedMotion && hasNavigated && !hasQuery ? ' is-animated' : ''}`}>
      {bodyContent}
    </div>
  );

  return (
    <>
      {/* Background Layer: calibrated React Bits LetterGlitch across desktop, tablet & phone (CSS fallback only for reduced motion) */}
      {useInteractiveBg ? (
        <div ref={bgLayerRef} className={`rb-bg-layer${isCompact ? ' is-compact' : ''}`} aria-hidden="true">
          <LetterGlitch
            glitchColors={isLight ? GLITCH_COLORS_LIGHT : GLITCH_COLORS_DARK}
            baseColor={isLight ? '#86868b' : '#6c707d'}
            fontFamily="'JetBrains Mono', ui-monospace, Menlo, monospace"
            fontSize={isCompact ? 11 : 13}
            spacing={isCompact ? 0.55 : 0.72}
            density={isCompact ? 0.72 : 0.78}
            baseOpacity={isLight ? (isCompact ? 0.08 : 0.09) : (isCompact ? 0.065 : 0.075)}
            glitchAmount={isLight ? (isCompact ? 0.18 : 0.22) : (isCompact ? 0.15 : 0.18)}
            speed={isCompact ? 0.24 : 0.30}
            smooth={true}
            interactive={true}
            cursorRadius={isCompact ? 132 : 155}
            clickEffect="none"
            flow={0.22}
            edgeFade={isCompact ? 0.09 : 0.12}
            centerFade={isCompact ? 0.48 : 0.56}
            intro={false}
            lightMode={isLight}
            dpr={isCompact ? phoneBgDpr : bgDpr}
            paused={Boolean(modalPaper)}
          />
        </div>
      ) : (
        <div className="static-grid-fallback" aria-hidden="true" />
      )}

      <div className="app-shell">
        <header className="navbar" inert={Boolean(modalPaper)}>
          <div className="container nav-inner">
            <button type="button" className="brand" onClick={goHome}>
              <span className="brand-seal">
                <ExamShelfMark size={38} />
              </span>
              <span className="brand-text" translate="no">
                <span className="brand-name">Exam<span className="brand-name-muted">Shelf</span></span>
                <span className="brand-tag">for YMCA PYQs</span>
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
                bounce={0}
                stretch={0}
                intro={false}
                highlightColor={isLight ? '#1d1d1f' : '#f7f8f8'}
                highlightTextColor={isLight ? '#ffffff' : '#08090a'}
                collapse="never"
                ariaLabel="Primary navigation"
              />
            </div>

            <div className="nav-right" ref={themeBtnWrapRef}>
              <FlipCard
                width={44}
                height={44}
                radius={22}
                flipped={isLight}
                onFlipChange={handleThemeToggle}
                axis="y"
                flipOnClick={true}
                draggable={false}
                tilt={true}
                tiltMax={7}
                glare={true}
                glareOpacity={0.08}
                hoverScale={1.02}
                stiffness={220}
                damping={26}
                shadow={false}
                background={isLight ? '#ffffff' : '#111214'}
                color={isLight ? '#1d1d1f' : '#f7f8f8'}
                ariaLabel={isLight ? 'Light theme active — switch to dark theme' : 'Dark theme active — switch to light theme'}
                className="theme-coin"
                front={<span className="theme-coin-face is-dark" aria-hidden="true"><MoonIcon /></span>}
                back={<span className="theme-coin-face is-light" aria-hidden="true"><SunIcon /></span>}
              />
            </div>
          </div>
          <div ref={scrollProgressRef} className="scroll-progress" aria-hidden="true" />
        </header>

        <main className={`container main-wrap${isHome ? ' is-home' : ''}`} inert={Boolean(modalPaper)}>
          <div
            key={pageKey}
            className={`${!reducedMotion && hasNavigated ? 'motion-stage is-animated ' : ''}${isWide ? 'wide-shell' : 'reading-shell'}`}
          >
            {pageHeaderNode}
            {pageBodyNode}
          </div>
        </main>

        <footer className="footer" inert={Boolean(modalPaper)}>
          <div className="container">
            <div className="footer-top">
              <div className="footer-brand">
                <button type="button" className="brand footer-brand-btn" onClick={goHome}>
                  <span className="brand-seal is-sm">
                    <ExamShelfMark size={24} />
                  </span>
                  <span className="brand-name" translate="no">Exam<span className="brand-name-muted">Shelf</span></span>
                </button>
                <span className="footer-brand-sep" aria-hidden="true" />
                <span className="footer-desc">Past papers. Brighter prep.</span>
              </div>
              <span className="footer-note">Free · No ads · Offline ready</span>
            </div>
            <div className="footer-bottom">
              <span className="footer-meta">
                <span className="footer-meta-seg">Unofficial student archive</span>
                <span className="footer-meta-dot" aria-hidden="true"> · </span>
                <span className="footer-meta-seg">Not affiliated with J.C.&nbsp;Bose University,&nbsp;YMCA</span>
              </span>
              <span className="footer-credit">Made by Pushkar Kataria</span>
            </div>
          </div>
        </footer>

        <nav className="mobile-dock" aria-label="Mobile navigation" inert={Boolean(modalPaper)}>
          <button type="button" className="mobile-dock-btn" disabled={isHome && !searchOpen && !hasQuery} onClick={goUpOneLevel}>
            <BackIcon /><span>Back</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${!isAbout && !hasQuery && !searchOpen ? 'active' : ''}`} aria-current={!isAbout && !hasQuery && !searchOpen ? 'page' : undefined} onClick={goHome}>
            <HomeIcon /><span>Home</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${!isAbout && (hasQuery || searchOpen) ? 'active' : ''}`} aria-current={!isAbout && (hasQuery || searchOpen) ? 'page' : undefined} onClick={openSearch}>
            <SearchIcon /><span>Search</span>
          </button>
          <button type="button" className={`mobile-dock-btn ${isAbout ? 'active' : ''}`} aria-current={isAbout ? 'page' : undefined} onClick={openAbout}>
            <InfoIcon /><span>About</span>
          </button>
        </nav>

        {modalPaper ? (
          <div
            key="pdf-modal"
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modalPaperTitle"
            onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
          >
            <div className="modal-dialog">
                <div className="modal-header">
                  <div>
                    <h2 id="modalPaperTitle">{modalPaper.subject}</h2>
                    <div className="modal-sub">{modalPaper.branchId} · {semShort(modalPaper.semester)} · {modalPaper.year}</div>
                  </div>
                  <div className="modal-actions">
                    <a className="btn-secondary" href={encodePath(modalPaper.path)} target="_blank" rel="noopener noreferrer" onClick={() => recordRecent(modalPaper)}>Open in tab</a>
                    {useDesktopFx ? (
                      <ChunkErrorBoundary
                        resetKey={modalPaper.path}
                        fallback={<a className="btn-download-mobile" href={encodePath(modalPaper.path)} download={modalPaper.filename}>Download PDF</a>}
                      >
                        <Suspense fallback={<a className="btn-download-mobile" href={encodePath(modalPaper.path)} download={modalPaper.filename}>Download PDF</a>}>
                          <SpecularButton
                            size="sm"
                            radius={8}
                            tint={accent}
                            tintOpacity={isLight ? 0.1 : 0.13}
                            intensity={0.38}
                            idleIntensity={0.14}
                            glow={0.12}
                            thickness={1}
                            textColor={isLight ? '#0066cc' : '#f7f8f8'}
                            lineColor={accent}
                            baseColor={accent}
                            followMouse={false}
                            onClick={() => triggerDownload(encodePath(modalPaper.path), modalPaper.filename)}
                          >
                            Download PDF
                          </SpecularButton>
                        </Suspense>
                      </ChunkErrorBoundary>
                    ) : (
                      <a className="btn-download-mobile" href={encodePath(modalPaper.path)} download={modalPaper.filename}>Download PDF</a>
                    )}
                    <button ref={modalCloseRef} type="button" className="icon-btn modal-close-btn" aria-label="Close preview (Escape)" onClick={closeModal}>
                      <span aria-hidden="true">×</span>
                    </button>
                    <kbd className="modal-esc" aria-hidden="true">Esc</kbd>
                  </div>
                </div>
                <div className="modal-body">
                  <ChunkErrorBoundary
                    resetKey={modalPaper.path}
                    fallback={
                      <div className="pdf-preview-error" role="alert">
                        <strong>Preview viewer could not load</strong>
                        <span>You may be offline or the app updated in the background. Open or download the PDF directly.</span>
                        <div className="pdf-preview-error-actions">
                          <button type="button" className="btn-secondary" onClick={() => window.location.reload()}>Retry</button>
                          <a className="btn-secondary" href={encodePath(modalPaper.path)} target="_blank" rel="noopener noreferrer">Open in tab</a>
                          <a className="btn-download-mobile" href={encodePath(modalPaper.path)} download={modalPaper.filename}>Download PDF</a>
                        </div>
                      </div>
                    }
                  >
                    <Suspense fallback={<div className="pdf-preview-status" role="status"><span className="pdf-spinner" aria-hidden="true" /><span>Loading PDF viewer…</span></div>}>
                      <PdfPreview src={encodePath(modalPaper.path)} filename={modalPaper.filename} onLoaded={syncCachedPdfs} />
                    </Suspense>
                  </ChunkErrorBoundary>
                </div>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className={`scroll-top-btn${showScrollTop ? ' is-visible' : ''}`}
          aria-label="Scroll back to top"
          tabIndex={showScrollTop ? 0 : -1}
          inert={Boolean(modalPaper)}
          onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
        >
          <ArrowUpIcon />
        </button>
      </div>
    </>
  );
}
