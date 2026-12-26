(() => {
  const SUN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
  const MOON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  const KEY = "ymca-pyq-theme";
  const COLORS = { dark: "#090a0d", light: "#f6f7f9" };

  function apply(theme, persist) {
    const t = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    const meta = document.getElementById("metaThemeColor");
    if (meta) meta.setAttribute("content", COLORS[t]);
    const icon = document.getElementById("themeIcon");
    if (icon) icon.innerHTML = t === "dark" ? SUN_SVG : MOON_SVG;
    const btn = document.getElementById("themeToggle");
    if (btn) btn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (persist) {
      try {
        localStorage.setItem(KEY, t);
      } catch {}
    }
  }

  let initial = null;
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark") initial = stored;
  } catch {}
  if (!initial) {
    const prefersLight =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: light)").matches;
    initial = prefersLight ? "light" : "dark";
  }
  apply(initial, false);

  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme");
      apply(curr === "dark" ? "light" : "dark", true);
    });
  }

  // React Bits PillNav gliding capsule indicator (slides smoothly inside track)
  let hoveredNavItem = null;

  function positionGlide(target) {
    const nav = document.getElementById("pillNav");
    const glide = document.getElementById("pillNavGlide");
    if (!nav || !glide) return;
    if (!target || target.offsetWidth === 0) {
      glide.style.opacity = "0";
      return;
    }
    glide.style.width = `${target.offsetWidth}px`;
    glide.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
    glide.style.opacity = "1";
  }

  function syncPillNav() {
    const nav = document.getElementById("pillNav");
    if (!nav) return;
    const active = nav.querySelector(".pill-nav__item.active");
    positionGlide(hoveredNavItem || active);
  }

  const nav = document.getElementById("pillNav");
  if (nav && typeof nav.querySelectorAll === "function") {
    nav.querySelectorAll(".pill-nav__item").forEach((item) => {
      item.addEventListener("pointerenter", (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        hoveredNavItem = item;
        positionGlide(item);
      });
    });
    nav.addEventListener("pointerleave", () => {
      hoveredNavItem = null;
      syncPillNav();
    });
  }

  window.syncPillNavGlide = syncPillNav;
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(syncPillNav);
  } else {
    syncPillNav();
  }
  if (typeof window.addEventListener === "function") {
    window.addEventListener("resize", syncPillNav, { passive: true });
    window.addEventListener("pageshow", () => {
      document.documentElement.classList.remove("is-page-leaving");
    });
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
      document.fonts.ready.then(syncPillNav);
    }
  }

  // Smooth cross-page fallback for standalone /about <-> / navigation
  const supportsCrossDocVT =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("view-transition-name: root");
  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!reducedMotion && !supportsCrossDocVT && typeof document.addEventListener === "function") {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && typeof e.target.closest === "function" ? e.target.closest("a[href]") : null;
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const rawHref = a.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;
      let url;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      document.documentElement.classList.add("is-page-leaving");
      setTimeout(() => {
        window.location.href = url.href;
      }, 130);
    });
  }

  // Subtle Premium Interaction (NO custom cursor overlay — pure native OS cursor):
  // 1) Damped radial light gently catching the 44px architectural grid lines
  // 2) Whisper-quiet grid-line pulse on click (very restrained, Linear/Stripe feel)
  // 3) Unified card edge highlight (MagicBento / SpotlightCard / SpecularButton)
  if (!reducedMotion && finePointer && typeof document.addEventListener === "function") {
    let targetX = (window.innerWidth || 1280) * 0.5;
    let targetY = 220;
    let curX = targetX;
    let curY = targetY;
    let rafId = 0;
    let lastLitCard = null;
    let lastLitBtn = null;

    const tickLight = () => {
      rafId = 0;
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      document.documentElement.style.setProperty("--cg-x", `${curX.toFixed(1)}px`);
      document.documentElement.style.setProperty("--cg-y", `${curY.toFixed(1)}px`);
      if (Math.abs(targetX - curX) > 0.35 || Math.abs(targetY - curY) > 0.35) {
        rafId = window.requestAnimationFrame(tickLight);
      }
    };

    const kickLight = () => {
      if (!rafId && typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(tickLight);
      }
    };

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        targetX = e.clientX;
        targetY = e.clientY;
        kickLight();

        const el = e.target && typeof e.target.closest === "function" ? e.target : null;
        const card = el ? el.closest(".paper-card, .bento-card") : null;
        if (lastLitCard && lastLitCard !== card) {
          lastLitCard.classList.remove("is-lit");
        }
        if (card) {
          lastLitCard = card;
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
          card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
          card.classList.add("is-lit");
        } else {
          lastLitCard = null;
        }

        const sBtn = el ? el.closest(".specular-btn") : null;
        if (lastLitBtn && lastLitBtn !== sBtn) {
          lastLitBtn.classList.remove("is-spec-lit");
        }
        if (sBtn) {
          lastLitBtn = sBtn;
          const br = sBtn.getBoundingClientRect();
          sBtn.style.setProperty("--sb-mx", `${(e.clientX - br.left).toFixed(1)}px`);
          sBtn.style.setProperty("--sb-my", `${(e.clientY - br.top).toFixed(1)}px`);
          sBtn.classList.add("is-spec-lit");
        } else {
          lastLitBtn = null;
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        const layer = document.getElementById("gridPulseLayer");
        if (!layer || typeof document.createElement !== "function") return;
        const pulse = document.createElement("span");
        pulse.className = "grid-pulse-dot";
        pulse.style.left = `${e.clientX}px`;
        pulse.style.top = `${e.clientY}px`;
        layer.appendChild(pulse);
        setTimeout(() => {
          if (pulse.parentNode) pulse.parentNode.removeChild(pulse);
        }, 560);
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerleave",
      () => {
        if (lastLitCard) { lastLitCard.classList.remove("is-lit"); lastLitCard = null; }
        if (lastLitBtn) { lastLitBtn.classList.remove("is-spec-lit"); lastLitBtn = null; }
      },
      { passive: true }
    );
  }
})();
