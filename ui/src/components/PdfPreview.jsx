import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;
const MAX_DESKTOP_FIT_WIDTH = 860;
const MAX_CANVAS_PIXELS = 12_000_000; // stay safely under iOS Safari's ~16.7 MP canvas limit

export default function PdfPreview({ src, filename, onLoaded }) {
  const scrollRef = useRef(null);
  const pageRefs = useRef(new Map());
  const canvasRefs = useRef(new Map());
  const renderTasksRef = useRef(new Map());
  const renderGenRef = useRef(new Map());
  const renderedKeysRef = useRef(new Map());
  const visiblePagesRef = useRef(new Set());
  const pdfDocRef = useRef(null);
  const ratiosRef = useRef([]);

  const [status, setStatus] = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSizes, setPageSizes] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);

  const cancelAllRenders = useCallback(() => {
    for (const [pageNum, gen] of renderGenRef.current.entries()) {
      renderGenRef.current.set(pageNum, gen + 1);
    }
    for (const task of renderTasksRef.current.values()) {
      try { task.cancel(); } catch {}
    }
    renderTasksRef.current.clear();
  }, []);

  // Track available viewport width inside the modal body
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth((prev) => (Math.abs(prev - w) >= 2 ? w : prev));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fetch PDF once (through sw.js cache when available) and parse with PDF.js
  useEffect(() => {
    let active = true;
    const abort = new AbortController();
    let loadingTask = null;

    cancelAllRenders();
    renderedKeysRef.current.clear();
    visiblePagesRef.current.clear();
    ratiosRef.current = [];
    if (pdfDocRef.current) {
      try { pdfDocRef.current.destroy(); } catch {}
      pdfDocRef.current = null;
    }

    setStatus('loading');
    setErrorMsg('');
    setNumPages(0);
    setCurrentPage(1);
    setPageSizes([]);
    setZoom(1);

    (async () => {
      try {
        const res = await fetch(src, { signal: abort.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        if (!active) return;

        onLoaded?.();

        loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(buf),
          useSystemFonts: true,
          useWasm: false,
          wasmUrl: '/assets/pdfjs-wasm/',
          verbosity: pdfjsLib.VerbosityLevel.ERRORS,
        });
        const doc = await loadingTask.promise;
        if (!active) {
          try { await doc.destroy(); } catch {}
          return;
        }
        pdfDocRef.current = doc;

        const page1 = await doc.getPage(1);
        const vp1 = page1.getViewport({ scale: 1 });
        const defaultRatio = vp1.height / Math.max(1, vp1.width);
        const initialRatios = new Array(doc.numPages).fill(defaultRatio);
        ratiosRef.current = initialRatios;

        setNumPages(doc.numPages);
        setPageSizes(initialRatios);
        setStatus('ready');
      } catch (err) {
        if (!active || abort.signal.aborted) return;
        setErrorMsg(err?.message || 'Unable to render this PDF inline.');
        setStatus('error');
      }
    })();

    return () => {
      active = false;
      abort.abort();
      cancelAllRenders();
      if (loadingTask) {
        try { loadingTask.destroy(); } catch {}
      }
      if (pdfDocRef.current) {
        try { pdfDocRef.current.destroy(); } catch {}
        pdfDocRef.current = null;
      }
      for (const canvas of canvasRefs.current.values()) {
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
    };
  }, [src, cancelAllRenders, onLoaded]);

  const computePageWidth = useCallback(() => {
    const avail = Math.max(240, (containerWidth || window.innerWidth) - (containerWidth <= 640 ? 16 : 36));
    const fitBase = containerWidth > 640 ? Math.min(avail, MAX_DESKTOP_FIT_WIDTH) : avail;
    return Math.floor(fitBase * zoom);
  }, [containerWidth, zoom]);

  const renderPage = useCallback(async (pageNum) => {
    const doc = pdfDocRef.current;
    const canvas = canvasRefs.current.get(pageNum);
    if (!doc || !canvas) return;

    const cssWidth = computePageWidth();
    if (cssWidth <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const renderKey = `${cssWidth}x${dpr.toFixed(2)}`;
    if (renderedKeysRef.current.get(pageNum) === renderKey) return;

    const prevTask = renderTasksRef.current.get(pageNum);
    if (prevTask) {
      try { prevTask.cancel(); } catch {}
      renderTasksRef.current.delete(pageNum);
    }
    const gen = (renderGenRef.current.get(pageNum) || 0) + 1;
    renderGenRef.current.set(pageNum, gen);

    try {
      const page = await doc.getPage(pageNum);
      if (pdfDocRef.current !== doc || renderGenRef.current.get(pageNum) !== gen) return;

      const baseVp = page.getViewport({ scale: 1 });
      const trueRatio = baseVp.height / Math.max(1, baseVp.width);
      if (Math.abs((ratiosRef.current[pageNum - 1] || 0) - trueRatio) > 0.01) {
        ratiosRef.current[pageNum - 1] = trueRatio;
        setPageSizes([...ratiosRef.current]);
      }

      let scale = (cssWidth / baseVp.width) * dpr;
      const rawPx = baseVp.width * scale * baseVp.height * scale;
      if (rawPx > MAX_CANVAS_PIXELS) {
        scale *= Math.sqrt(MAX_CANVAS_PIXELS / rawPx);
      }
      const viewport = page.getViewport({ scale });
      const cssHeight = Math.round(cssWidth * trueRatio);

      const liveCanvas = canvasRefs.current.get(pageNum);
      if (!liveCanvas || pdfDocRef.current !== doc || renderGenRef.current.get(pageNum) !== gen) return;

      liveCanvas.width = Math.max(1, Math.floor(viewport.width));
      liveCanvas.height = Math.max(1, Math.floor(viewport.height));
      liveCanvas.style.width = `${cssWidth}px`;
      liveCanvas.style.height = `${cssHeight}px`;

      const task = page.render({ canvas: liveCanvas, viewport });
      renderTasksRef.current.set(pageNum, task);
      await task.promise;
      if (renderGenRef.current.get(pageNum) === gen && renderTasksRef.current.get(pageNum) === task) {
        renderTasksRef.current.delete(pageNum);
        renderedKeysRef.current.set(pageNum, renderKey);
      }
    } catch (err) {
      if (err?.name !== 'RenderingCancelledException' && renderGenRef.current.get(pageNum) === gen) {
        renderedKeysRef.current.delete(pageNum);
      }
    }
  }, [computePageWidth]);

  // Re-render visible pages whenever zoom or container width changes
  useEffect(() => {
    if (status !== 'ready' || !numPages) return;
    renderedKeysRef.current.clear();
    if (visiblePagesRef.current.size === 0) {
      renderPage(1);
      if (numPages >= 2) renderPage(2);
    } else {
      for (const p of visiblePagesRef.current) {
        renderPage(p);
      }
    }
  }, [status, numPages, containerWidth, zoom, renderPage]);

  // Lazy-render pages near viewport and track active page number while scrolling
  useEffect(() => {
    const root = scrollRef.current;
    if (status !== 'ready' || !root || !numPages) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const p = Number(entry.target.dataset.page);
          if (!p) continue;
          if (entry.isIntersecting) {
            visiblePagesRef.current.add(p);
            renderPage(p);
          } else {
            visiblePagesRef.current.delete(p);
            const gen = (renderGenRef.current.get(p) || 0) + 1;
            renderGenRef.current.set(p, gen);
            const prevTask = renderTasksRef.current.get(p);
            if (prevTask) {
              try { prevTask.cancel(); } catch {}
              renderTasksRef.current.delete(p);
            }
            renderedKeysRef.current.delete(p);
            const c = canvasRefs.current.get(p);
            if (c) {
              c.width = 0;
              c.height = 0;
            }
          }
        }
      },
      { root, rootMargin: '450px 0px' }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        }
        if (best) {
          const p = Number(best.target.dataset.page);
          if (p) setCurrentPage(p);
        }
      },
      { root, threshold: [0.25, 0.5, 0.75] }
    );

    for (let p = 1; p <= numPages; p++) {
      const node = pageRefs.current.get(p);
      if (node) {
        loadObserver.observe(node);
        activeObserver.observe(node);
      }
    }

    return () => {
      loadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [status, numPages, renderPage]);

  const pageWidth = computePageWidth();

  return (
    <div className="pdf-preview">
      <div className="pdf-preview-toolbar" aria-label="PDF viewer controls">
        <span className="pdf-preview-page-badge">
          {status === 'ready' && numPages > 0 ? `${currentPage} / ${numPages}` : status === 'loading' ? 'Loading…' : 'PDF'}
        </span>
        <div className="pdf-preview-zoom-group">
          <button
            type="button"
            className="pdf-tool-btn"
            aria-label="Zoom out"
            disabled={status !== 'ready' || zoom <= MIN_ZOOM}
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))}
          >
            −
          </button>
          <button
            type="button"
            className="pdf-tool-btn pdf-tool-zoom-readout"
            aria-label={`Zoom ${Math.round(zoom * 100)}%, reset to fit width`}
            disabled={status !== 'ready' || zoom === 1}
            onClick={() => setZoom(1)}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="pdf-tool-btn"
            aria-label="Zoom in"
            disabled={status !== 'ready' || zoom >= MAX_ZOOM}
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))}
          >
            +
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="pdf-preview-scroll" tabIndex={0} role="region" aria-label="PDF pages">
        {status === 'loading' ? (
          <div className="pdf-preview-status" role="status">
            <span className="pdf-spinner" aria-hidden="true" />
            <span>Loading paper preview…</span>
          </div>
        ) : null}

        {status === 'error' ? (
          <div className="pdf-preview-error" role="alert">
            <p>Could not display this PDF inline ({errorMsg}).</p>
            <div className="pdf-preview-error-actions">
              <a className="btn-secondary" href={src} target="_blank" rel="noopener noreferrer">Open in tab</a>
              <a className="btn-secondary" href={src} download={filename}>Download PDF</a>
            </div>
          </div>
        ) : null}

        {status === 'ready' ? (
          <div className="pdf-pages-stack">
            {pageSizes.map((ratio, idx) => {
              const pageNum = idx + 1;
              const estHeight = Math.round(pageWidth * ratio);
              return (
                <div
                  key={pageNum}
                  data-page={pageNum}
                  ref={(node) => {
                    if (node) pageRefs.current.set(pageNum, node);
                    else pageRefs.current.delete(pageNum);
                  }}
                  className="pdf-page-sheet"
                  style={{ width: `${pageWidth}px`, minHeight: `${estHeight}px` }}
                >
                  <canvas
                    ref={(node) => {
                      if (node) canvasRefs.current.set(pageNum, node);
                      else canvasRefs.current.delete(pageNum);
                    }}
                    aria-label={`Page ${pageNum} of ${numPages}`}
                    style={{ width: `${pageWidth}px`, height: `${estHeight}px` }}
                  />
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
