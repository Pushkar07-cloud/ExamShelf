(() => {
  const FOLDER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`;
  const ARROW_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
  const BACK_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`;
  const CHECK_SVG = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="2.2 6.2 4.8 8.8 9.8 3.2"/></svg>`;

  const DEPARTMENTS = [
    {
      id: "mechanical",
      title: "Mechanical Engineering",
      description: "Mechanical Engineering, Robotics & Artificial Intelligence (RAI), and Hindi Medium.",
      ids: ["ME", "RAI", "ME-Hindi"],
    },
    {
      id: "computing",
      title: "Computer Engineering",
      description: "Computer Science & Engineering and Information Technology.",
      ids: ["CSE", "IT"],
    },
    {
      id: "electronics",
      title: "Electronics Engineering",
      description: "ECE, Electronics & Computer (ENC), Electronics & IoT, and Electronics.",
      ids: ["ECE", "ENC", "IoT", "ELX"],
    },
    {
      id: "electrical",
      title: "Electrical Engineering",
      description: "Electrical Engineering and Electronics & Instrumentation Control.",
      ids: ["EE", "EIC"],
    },
    {
      id: "civil",
      title: "Civil & Environmental",
      description: "Civil Engineering infrastructure and Environmental Engineering.",
      ids: ["CVL", "ENV"],
    },
  ];

  const state = {
    branches: [],
    branchMap: new Map(),
    papers: [],
    papersByBranch: new Map(),
    papersByKey: new Map(),
    deptId: null,
    branchId: null,
    sem: null,
    page: "home",
    inOther: false,
    viewAll: false,
    showElectives: false,
    subject: null,
    branchFilters: [],
    query: "",
    searchOpen: false,
    searchAllBranches: false,
    searchLimit: 90,
  };

  let modalCloseTimer = null;
  let searchDebounceTimer = null;
  let transitionTimer = null;
  let transitionSeq = 0;
  let lastFocusedEl = null;

  const els = {
    liveStatus: document.getElementById("liveStatus"),
    mainContent: document.getElementById("mainContent"),
    pageHeader: document.getElementById("pageHeader"),
    crumbRow: document.getElementById("crumbRow"),
    headerCopy: document.getElementById("headerCopy"),
    pageTitle: document.getElementById("pageTitle"),
    pageSub: document.getElementById("pageSub"),
    mastheadStats: document.getElementById("mastheadStats"),
    searchRow: document.getElementById("searchRow"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    searchKbd: document.getElementById("searchKbd"),
    searchScopeBar: document.getElementById("searchScopeBar"),
    contentArea: document.getElementById("contentArea"),
    brandHome: document.getElementById("brandHome"),
    navDepartments: document.getElementById("navDepartments"),
    navAbout: document.getElementById("navAbout"),
    footerDepartments: document.getElementById("footerDepartments"),
    footerAbout: document.getElementById("footerAbout"),
    navSearchFocus: document.getElementById("navSearchFocus"),
    mobBackBtn: document.getElementById("mobBackBtn"),
    mobDeptsBtn: document.getElementById("mobDeptsBtn"),
    mobSearchBtn: document.getElementById("mobSearchBtn"),
    mobAboutBtn: document.getElementById("mobAboutBtn"),
    pdfModal: document.getElementById("pdfModal"),
    modalTitle: document.getElementById("modalTitle"),
    modalSubtitle: document.getElementById("modalSubtitle"),
    modalOpenTab: document.getElementById("modalOpenTab"),
    modalDownload: document.getElementById("modalDownload"),
    modalClose: document.getElementById("modalClose"),
    pdfFrame: document.getElementById("pdfFrame"),
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function encodePath(p) {
    return p.split("/").map(encodeURIComponent).join("/");
  }

  function normAlpha(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function levenshtein(a, b, maxDist) {
    if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
    const prev = new Array(b.length + 1);
    const curr = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j += 1) prev[j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      curr[0] = i;
      let rowMin = curr[0];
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
    const rawTitle = String(title || "").trim();
    const rawSubj = String(subject || "").trim();
    if (!rawTitle) return true;
    const a = normAlpha(rawTitle);
    const b = normAlpha(rawSubj);
    if (!a || a === b) return true;
    // Suppress minor typo/plural duplicates (e.g. "Commuication systems" under "Communication Systems")
    // while keeping distinct titles, Hindi translations, course codes, or numbered series (I/II/1/2).
    if (a.length < 8 || b.length < 8) return false;
    if (/\d/.test(rawTitle) !== /\d/.test(rawSubj)) return false;
    const titleWords = rawTitle.split(/\s+/).filter(Boolean);
    const subjWords = rawSubj.split(/\s+/).filter(Boolean);
    if (titleWords.length !== subjWords.length) return false;
    const lastA = titleWords[titleWords.length - 1].toLowerCase();
    const lastB = subjWords[subjWords.length - 1].toLowerCase();
    const romanRe = /^(i|ii|iii|iv|v|vi)$/;
    if (romanRe.test(lastA) || romanRe.test(lastB)) return lastA === lastB;
    const dist = levenshtein(a, b, 2);
    return dist <= 2;
  }

  function formatBytes(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function semLabel(s) {
    return s > 0 ? `Semester ${s}` : "Misc";
  }

  function semShort(s) {
    return s > 0 ? `Sem ${s}` : "Misc";
  }

  function getDept(deptId) {
    return DEPARTMENTS.find((d) => d.id === deptId) || null;
  }

  function getDeptForBranch(branchId) {
    return DEPARTMENTS.find((d) => d.ids.includes(branchId)) || null;
  }

  function announce(msg) {
    if (els.liveStatus) {
      els.liveStatus.textContent = msg;
    }
  }

  function spawnBentoRipple(el, clientX, clientY) {
    if (!el || typeof document.createElement !== "function") return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const wave = document.createElement("span");
    wave.className = "bento-ripple";
    const size = Math.max(rect.width, rect.height) * 1.6;
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${(clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
    wave.style.top = `${(clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;
    if (typeof el.appendChild === "function") {
      el.appendChild(wave);
      setTimeout(() => {
        if (wave.parentNode) wave.parentNode.removeChild(wave);
      }, 520);
    }
  }

  function branchDeptTone(branchId) {
    if (branchId === "Common") return "is-cmn";
    if (["ME", "RAI", "ME-Hindi"].includes(branchId)) return "is-mech";
    if (["CSE", "IT"].includes(branchId)) return "is-comp";
    if (["ECE", "ENC", "IoT", "ELX"].includes(branchId)) return "is-elec";
    if (["EE", "EIC"].includes(branchId)) return "is-pwr";
    if (["CVL", "ENV"].includes(branchId)) return "is-civ";
    return "is-pwr";
  }

  function renderSourceStackMini(list, labelText) {
    const srcs = [...new Set(list.map((p) => p.branchId))].sort();
    if (srcs.length === 0) return escapeHtml(labelText);
    const seenTones = [];
    for (const b of srcs) {
      const tone = branchDeptTone(b);
      if (!seenTones.includes(tone)) seenTones.push(tone);
      if (seenTones.length === 3) break;
    }
    const dots = seenTones
      .map((tone) => `<span class="source-stack-dot ${tone}" aria-hidden="true"></span>`)
      .join("");
    const title = `Shared from ${srcs.join(", ")}`;
    return `<span class="source-stack-mini" title="${escapeHtml(title)}"><span class="source-stack-dots">${dots}</span><span class="source-stack-count">${escapeHtml(labelText)}</span></span>`;
  }

  function renderSplitFlapNumber(numStr) {
    const s = String(numStr);
    let idx = 0;
    const tiles = [...s]
      .map((ch) => {
        if (ch === ",") {
          return `<span class="split-flap__sep" aria-hidden="true">,</span>`;
        }
        const i = idx;
        idx += 1;
        return `<span class="split-flap__tile" style="--flap-i:${i}" aria-hidden="true">${escapeHtml(ch)}</span>`;
      })
      .join("");
    return `<span class="split-flap"><span class="sr-only">${escapeHtml(s)}</span>${tiles}</span>`;
  }

  function buildIndexes() {
    state.papersByBranch = new Map();
    state.papersByKey = new Map();
    for (const p of state.papers) {
      if (!state.papersByBranch.has(p.branchId)) state.papersByBranch.set(p.branchId, []);
      state.papersByBranch.get(p.branchId).push(p);
      if (p.canonicalKey) {
        if (!state.papersByKey.has(p.canonicalKey)) state.papersByKey.set(p.canonicalKey, []);
        state.papersByKey.get(p.canonicalKey).push(p);
      }
      const b = state.branchMap.get(p.branchId);
      p._subjLower = (p.subject || "").toLowerCase();
      p._codeLower = (p.courseCode || "").toLowerCase();
      p._titleLower = (p.title || "").toLowerCase();
      p._searchText = `${p.subject} ${p.title} ${p.courseCode} ${p.branchId} ${b ? b.name : ""} ${p.year} ${p.filename} sem ${p.semester}`.toLowerCase();
    }
  }

  function branchPapers(branchId) {
    if (state.papersByBranch.has(branchId)) return state.papersByBranch.get(branchId);
    return state.papers.filter((p) => p.branchId === branchId);
  }

  function branchSemesters(branchId) {
    const sems = new Set(branchPapers(branchId).map((p) => p.semester));
    if (branchId !== "Common") sems.add(1);
    return [...sems].sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
  }

  function getOtherBranchPapers(branchId, sem) {
    const own = branchPapers(branchId).filter((p) => p.semester === sem);
    const keyToSubj = new Map();
    for (const p of own) {
      if (p.canonicalKey && !keyToSubj.has(p.canonicalKey)) {
        keyToSubj.set(p.canonicalKey, p.subject);
      }
    }

    const includeCommonSem = branchId !== "Common" && (sem === 1 || sem === 2);
    if (keyToSubj.size === 0 && !includeCommonSem) return [];

    const candidates = [];
    for (const key of keyToSubj.keys()) {
      const list = state.papersByKey.get(key) || [];
      for (const p of list) candidates.push(p);
    }
    if (includeCommonSem) {
      for (const p of branchPapers("Common")) {
        if (p.semester === sem) candidates.push(p);
      }
    }

    const seenKeys = new Set();
    const matched = [];
    for (const p of candidates) {
      if (p.branchId === branchId) continue;
      const dedupKey = `${p.branchId}|${p.canonicalKey || p.subject}|${p.year}|${p.filename}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      matched.push({
        ...p,
        mappedSubject: (p.canonicalKey && keyToSubj.get(p.canonicalKey)) || p.subject,
      });
    }
    return matched;
  }

  function yearSummary(list) {
    const yrs = [...new Set(list.map((p) => p.year).filter((y) => /^20\d{2}$/.test(y)))].sort();
    if (yrs.length === 0) return "Year archive";
    if (yrs.length === 1) return `Year ${yrs[0]}`;
    return `${yrs[0]}–${yrs[yrs.length - 1]}`;
  }

  function syncHash() {
    let h = "#/";
    if (state.page === "about") {
      h = "#/about";
    } else if (state.branchId) {
      h = `#/branch/${encodeURIComponent(state.branchId)}`;
      if (state.sem !== null) {
        h += `/sem/${state.sem}`;
        if (state.inOther) {
          h += "/other";
          if (state.subject) {
            h += `/${encodeURIComponent(state.subject)}`;
          } else if (state.viewAll) {
            h += "/all";
          }
        } else if (state.subject) {
          h += `/${encodeURIComponent(state.subject)}`;
        } else if (state.viewAll) {
          h += "/all";
        }
      }
    } else if (state.deptId) {
      h = `#/dept/${encodeURIComponent(state.deptId)}`;
    }
    if (window.location.hash !== h) {
      history.pushState(null, "", h);
    }
  }

  function loadFromHash() {
    const raw = window.location.hash.replace(/^#\/?/, "");
    state.page = "home";
    state.deptId = null;
    state.branchId = null;
    state.sem = null;
    state.inOther = false;
    state.viewAll = false;
    state.showElectives = false;
    state.subject = null;
    state.branchFilters = [];
    if (!raw) return;

    const parts = raw.split("/").filter(Boolean);
    if (parts[0] === "about") {
      state.page = "about";
      return;
    }
    if (parts[0] === "dept" && parts[1]) {
      const dId = decodeURIComponent(parts[1]);
      if (getDept(dId)) {
        state.deptId = dId;
      }
      return;
    }

    if (parts[0] === "branch" && parts[1]) {
      const bId = decodeURIComponent(parts[1]);
      if (state.branchMap.has(bId) && bId !== "Common") {
        state.branchId = bId;
        const dept = getDeptForBranch(bId);
        state.deptId = dept ? dept.id : null;
        if (parts[2] === "sem" && parts[3] !== undefined) {
          const s = Number(parts[3]);
          if (Number.isInteger(s) && s >= 0 && s <= 8) {
            state.sem = s;
            if (parts[4] === "other") {
              state.inOther = true;
              if (parts[5] === "all") {
                state.viewAll = true;
              } else if (parts[5]) {
                state.subject = decodeURIComponent(parts[5]);
              }
            } else if (parts[4] === "all") {
              state.viewAll = true;
            } else if (parts[4]) {
              state.subject = decodeURIComponent(parts[4]);
            }
          }
        }
      }
    }
  }

  function renderHeader() {
    const isAbout = state.page === "about";
    const branch = !isAbout && state.branchId ? state.branchMap.get(state.branchId) : null;
    const dept = !isAbout && state.deptId ? getDept(state.deptId) : null;
    const sem = state.sem;
    const hasQuery = !isAbout && Boolean(state.query.trim());
    const isHome = !isAbout && !dept && !branch && !hasQuery;
    const isWide = hasQuery || Boolean(branch && (state.subject || state.inOther || state.viewAll));

    if (els.pageHeader) {
      els.pageHeader.classList.toggle("hidden", isAbout);
      els.pageHeader.classList.toggle("is-wide", isWide);
    }
    if (els.contentArea) els.contentArea.classList.toggle("is-wide", !isAbout && isWide);

    const navSearch = document.getElementById("navSearchFocus");
    const searchActive = !isAbout && (hasQuery || state.searchOpen);
    if (els.navDepartments) {
      const deptActive = !isAbout && !searchActive;
      if (deptActive) {
        els.navDepartments.setAttribute("aria-current", isHome ? "page" : "true");
        els.navDepartments.classList.add("active");
      } else {
        els.navDepartments.removeAttribute("aria-current");
        els.navDepartments.classList.remove("active");
      }
    }
    if (navSearch) {
      navSearch.classList.toggle("active", searchActive);
    }
    if (els.navAbout) {
      els.navAbout.classList.toggle("active", isAbout);
      if (isAbout) els.navAbout.setAttribute("aria-current", "page");
      else els.navAbout.removeAttribute("aria-current");
    }
    if (typeof window.syncPillNavGlide === "function") {
      window.syncPillNavGlide();
    }

    // Keep mobile bottom dock synced with active route & back state
    if (els.mobBackBtn) {
      els.mobBackBtn.disabled = isHome && !searchActive;
    }
    if (els.mobDeptsBtn) {
      const mobDeptActive = !isAbout && !searchActive;
      els.mobDeptsBtn.classList.toggle("active", mobDeptActive);
      if (isHome && mobDeptActive) els.mobDeptsBtn.setAttribute("aria-current", "page");
      else els.mobDeptsBtn.removeAttribute("aria-current");
    }
    if (els.mobSearchBtn) {
      els.mobSearchBtn.classList.toggle("active", searchActive);
    }
    if (els.mobAboutBtn) {
      els.mobAboutBtn.classList.toggle("active", isAbout);
      if (isAbout) els.mobAboutBtn.setAttribute("aria-current", "page");
      else els.mobAboutBtn.removeAttribute("aria-current");
    }
    if (isAbout) return;

    // 1. Unified single-row top Breadcrumb Bar
    if (hasQuery) {
      els.crumbRow.classList.add("hidden");
      els.crumbRow.innerHTML = "";
    } else if (branch) {
      const onPaperView = Boolean(state.subject || state.inOther || state.viewAll);
      els.crumbRow.classList.remove("hidden");
      els.crumbRow.innerHTML = `
        <div class="crumb-left">
          <button class="back-btn" id="crumbBackBtn" type="button">${BACK_SVG}<span>Back</span></button>
          <div class="crumb-trail">
            <button class="crumb-link" id="topBackHome" type="button">Departments</button>
            <span class="crumb-sep" aria-hidden="true">/</span>
            ${
              dept
                ? `<button class="crumb-link" id="topBackDept" type="button">${escapeHtml(dept.title)}</button>
                   <span class="crumb-sep" aria-hidden="true">/</span>`
                : ""
            }
            ${
              sem === null
                ? `<span class="crumb-current">${escapeHtml(branch.shortCode)}</span>`
                : onPaperView
                ? `<button class="crumb-link" id="topBackBranch" type="button">${escapeHtml(branch.shortCode)}</button>
                   <span class="crumb-sep" aria-hidden="true">/</span>
                   <button class="crumb-link" id="topBackSem" type="button">${semShort(sem)}</button>`
                : `<button class="crumb-link" id="topBackBranch" type="button">${escapeHtml(branch.shortCode)}</button>
                   <span class="crumb-sep" aria-hidden="true">/</span>
                   <span class="crumb-current">${semShort(sem)}</span>`
            }
          </div>
        </div>
        ${sem === null ? `<span class="crumb-current">${branchPapers(branch.id).length} papers</span>` : ""}
      `;
    } else if (dept) {
      const deptBranches = dept.ids.map((id) => state.branchMap.get(id)).filter(Boolean);
      const total = deptBranches.reduce((sum, b) => sum + branchPapers(b.id).length, 0);
      els.crumbRow.classList.remove("hidden");
      els.crumbRow.innerHTML = `
        <div class="crumb-left">
          <button class="back-btn" id="crumbBackBtn" type="button">${BACK_SVG}<span>Back</span></button>
          <div class="crumb-trail">
            <button class="crumb-link" id="topBackHome" type="button">Departments</button>
            <span class="crumb-sep" aria-hidden="true">/</span>
            <span class="crumb-current">${escapeHtml(dept.title)}</span>
          </div>
        </div>
        <span class="crumb-current">${deptBranches.length} branches · ${total} papers</span>
      `;
    } else {
      els.crumbRow.classList.add("hidden");
      els.crumbRow.innerHTML = "";
    }

    // 2. Single clear Page Heading & Concise Subtitle
    if (hasQuery) {
      els.pageTitle.textContent = "Search Archive";
      els.pageSub.textContent =
        state.branchId && !state.searchAllBranches
          ? `Showing matches in ${branch.name}`
          : dept && !state.searchAllBranches
          ? `Showing matches in ${dept.title}`
          : "Showing matches across all B.Tech departments";
    } else if (branch) {
      if (sem === null) {
        const sems = branchSemesters(branch.id);
        els.pageTitle.textContent = branch.name;
        els.pageSub.textContent = `${sems.length} semester folder${sems.length === 1 ? "" : "s"} · Select a semester below`;
      } else if (state.subject) {
        els.pageTitle.textContent = state.subject;
        els.pageSub.textContent = state.inOther
          ? `Other branches · Same syllabus (${semLabel(sem)})`
          : `${branch.name} · ${semLabel(sem)}`;
      } else if (state.inOther && !state.viewAll) {
        els.pageTitle.textContent = "Common & Other Branch Papers";
        els.pageSub.textContent = `${branch.name} · ${semLabel(sem)}`;
      } else if (state.viewAll) {
        els.pageTitle.textContent = state.inOther
          ? `All Shared Papers · ${semShort(sem)}`
          : `All ${branch.id} Papers · ${semShort(sem)}`;
        els.pageSub.textContent = `${branch.name} · ${semLabel(sem)}`;
      } else {
        els.pageTitle.textContent = branch.name;
        const cnt = branchPapers(branch.id).filter((p) => p.semester === sem).length;
        if (cnt > 0) {
          els.pageSub.textContent = `${semLabel(sem)} · ${cnt} branch paper${cnt === 1 ? "" : "s"}`;
        } else {
          const sharedCnt = getOtherBranchPapers(branch.id, sem).length;
          els.pageSub.textContent = `${semLabel(sem)} · ${sharedCnt} shared first-year paper${sharedCnt === 1 ? "" : "s"}`;
        }
      }
    } else if (dept) {
      els.pageTitle.textContent = dept.title;
      els.pageSub.textContent = "Select your branch below";
    } else {
      els.pageTitle.textContent = "B.Tech Question Papers";
      els.pageSub.textContent = "Select a department or search across all semesters";
    }

    // Quiet Swiss masthead index figures (Home only)
    if (els.mastheadStats) {
      if (isHome) {
        const visibleBranches = DEPARTMENTS.reduce(
          (sum, d) => sum + d.ids.filter((id) => state.branchMap.has(id)).length,
          0
        );
        const totalPapers = state.papers.length.toLocaleString();
        els.mastheadStats.classList.remove("hidden");
        els.mastheadStats.innerHTML = `
          <div class="masthead-stat"><strong>${DEPARTMENTS.length}</strong><span>depts</span></div>
          <div class="masthead-stat"><strong>${visibleBranches}</strong><span>branches</span></div>
          <div class="masthead-stat"><strong>${renderSplitFlapNumber(totalPapers)}</strong><span>papers</span></div>
        `;
      } else {
        els.mastheadStats.classList.add("hidden");
        els.mastheadStats.innerHTML = "";
      }
    }

    // 3. Keep Search visible on Home, or on inner pages when actively opened/typed
    const showSearch = isHome || state.searchOpen || hasQuery;
    els.searchRow.classList.toggle("hidden", !showSearch);
    els.searchClearBtn.classList.toggle("hidden", !hasQuery);
    els.searchKbd.classList.toggle("hidden", hasQuery);

    if (branch) {
      els.searchScopeBar.classList.remove("hidden");
      els.searchScopeBar.innerHTML = `
        <button class="scope-btn ${!state.searchAllBranches ? "active" : ""}" data-scope="local" type="button">In ${escapeHtml(branch.id)}</button>
        <button class="scope-btn ${state.searchAllBranches ? "active" : ""}" data-scope="all" type="button">All departments</button>
      `;
    } else if (dept) {
      els.searchScopeBar.classList.remove("hidden");
      els.searchScopeBar.innerHTML = `
        <button class="scope-btn ${!state.searchAllBranches ? "active" : ""}" data-scope="local" type="button">In ${escapeHtml(dept.title)}</button>
        <button class="scope-btn ${state.searchAllBranches ? "active" : ""}" data-scope="all" type="button">All departments</button>
      `;
    } else {
      els.searchScopeBar.classList.add("hidden");
      els.searchScopeBar.innerHTML = "";
    }
  }

  function renderBranchRow(b, idx) {
    const list = branchPapers(b.id);
    const sems = branchSemesters(b.id).filter((s) => s > 0);
    const semRange = sems.length > 0 ? `Sem ${sems[0]}–${sems[sems.length - 1]}` : "General";
    const num = String(idx + 1).padStart(2, "0");
    return `
      <button class="bento-card is-branch-card" data-branch-card="${escapeHtml(b.id)}" style="--stagger:${Math.min(idx, 5)}" type="button">
        <div class="bento-card__top">
          <span class="bento-chip is-accent" translate="no">${escapeHtml(b.shortCode)}</span>
          <span class="bento-index">${num}</span>
        </div>
        <div class="bento-card__body">
          <div class="bento-card__title">${escapeHtml(b.name)}</div>
          <div class="bento-card__sub">${escapeHtml(b.description)}</div>
        </div>
        <div class="bento-card__foot">
          <span class="bento-meta">${list.length} papers · ${semRange}</span>
          <span class="bento-arrow">${ARROW_SVG}</span>
        </div>
      </button>
    `;
  }

  function uniqueCourseCodes(list) {
    const byNorm = new Map();
    for (const p of list) {
      const code = String(p.courseCode || "").trim();
      if (!code) continue;
      const key = normAlpha(code);
      if (!key) continue;
      const existing = byNorm.get(key);
      if (!existing || (code.includes("/") && !existing.includes("/"))) {
        byNorm.set(key, code);
      }
    }
    return [...byNorm.values()].slice(0, 2);
  }

  function renderSubjectRow(subj, list, idx, scope) {
    const codes = uniqueCourseCodes(list);
    const srcs = [...new Set(list.map((p) => p.branchId))].sort();
    const subText =
      scope === "other"
        ? `From ${srcs.join(", ")} · ${yearSummary(list)}`
        : codes.length > 0
        ? `${codes.join(", ")} · ${yearSummary(list)}`
        : yearSummary(list);
    return `
      <button class="subject-row" data-open-subject="${escapeHtml(subj)}" data-open-scope="${scope}" style="--stagger:${Math.min(idx, 5)}" type="button">
        <div class="subject-row-main">
          <div class="subject-row-title">${escapeHtml(subj)}</div>
          <div class="subject-row-meta">${escapeHtml(subText)}</div>
        </div>
        <div class="subject-row-right">
          ${scope === "other" ? renderSourceStackMini(list, `${list.length}`) : `<span>${list.length} paper${list.length === 1 ? "" : "s"}</span>`}
          ${ARROW_SVG}
        </div>
      </button>
    `;
  }

  function renderHome() {
    const cardsHtml = DEPARTMENTS.map((dept, idx) => {
      const deptBranches = dept.ids.map((id) => state.branchMap.get(id)).filter(Boolean);
      const totalPapers = deptBranches.reduce((sum, b) => sum + branchPapers(b.id).length, 0);
      const featuredClass = idx < 2 ? "is-featured" : "is-compact";
      const num = String(idx + 1).padStart(2, "0");
      const chips = deptBranches
        .map((b) => `<span class="bento-chip" translate="no">${escapeHtml(b.id)}</span>`)
        .join("");
      return `
        <button class="bento-card ${featuredClass}" data-dept-card="${escapeHtml(dept.id)}" style="--stagger:${Math.min(idx, 5)}" type="button">
          <div class="bento-card__top">
            <span class="bento-index">${num}</span>
            <span class="bento-count">${totalPapers} papers</span>
          </div>
          <div class="bento-card__body">
            <div class="bento-card__title">${escapeHtml(dept.title)}</div>
            <div class="bento-card__sub">${escapeHtml(dept.description)}</div>
          </div>
          <div class="bento-card__foot">
            <div class="bento-chips">${chips}</div>
            <span class="bento-arrow">${ARROW_SVG}</span>
          </div>
        </button>
      `;
    }).join("");

    els.contentArea.innerHTML = `<div class="magic-bento">${cardsHtml}</div>`;
  }

  function renderDepartment() {
    const dept = getDept(state.deptId);
    if (!dept) {
      renderHome();
      return;
    }
    const deptBranches = dept.ids.map((id) => state.branchMap.get(id)).filter(Boolean);
    const cardsHtml = deptBranches.map((b, idx) => renderBranchRow(b, idx)).join("");
    els.contentArea.innerHTML = `<div class="branches-grid">${cardsHtml}</div>`;
  }

  function renderPaperCards(list, highlightBranchId = null) {
    const cards = list
      .map((p, idx) => {
        const href = encodePath(p.path);
        const isOwn = highlightBranchId && p.branchId === highlightBranchId;
        const subText = isRedundantTitle(p.title, p.subject) ? "" : p.title;
        const showCode = Boolean(p.courseCode) && !subText.toUpperCase().includes(p.courseCode.toUpperCase());
        return `
          <article class="paper-card" style="--stagger:${Math.min(idx, 5)}">
            <div>
              <div class="paper-meta-top">
                <span class="source-tag ${isOwn ? "is-own" : ""}" translate="no">${escapeHtml(p.branchId)}</span>
                <span>${semShort(p.semester)} · ${escapeHtml(p.year)}</span>
              </div>
              <div class="paper-title">${escapeHtml(p.subject)}</div>
              ${subText ? `<div class="paper-subline">${escapeHtml(subText)}</div>` : ""}
              ${showCode ? `<div class="paper-code" translate="no">${escapeHtml(p.courseCode)}</div>` : ""}
            </div>
            <div class="paper-bottom">
              <div class="file-meta">
                <span class="file-name" title="${escapeHtml(p.filename)}">${escapeHtml(p.filename)}</span>
                <span>${formatBytes(p.sizeBytes)}</span>
              </div>
              <div class="paper-actions">
                <button class="btn-secondary preview-btn" data-id="${escapeHtml(p.id)}" type="button">Preview</button>
                <a class="btn-primary specular-btn" href="${href}" download="${escapeHtml(p.filename)}">Download</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    return `<div class="papers-grid">${cards}</div>`;
  }

  function applyBranchFilterPills(list) {
    const branches = [...new Set(list.map((p) => p.branchId))].sort();
    if (branches.length <= 1) {
      state.branchFilters = [];
      return { items: list, html: "" };
    }

    const available = new Set(branches);
    state.branchFilters = state.branchFilters.filter((b) => available.has(b));
    const selected = new Set(state.branchFilters);
    const isAll = selected.size === 0;

    const pillsHtml = [
      `<button class="branch-pill ${isAll ? "active" : ""}" data-branch-filter="all" aria-pressed="${isAll}" type="button">All</button>`,
      ...branches.map((b) => {
        const active = selected.has(b);
        return `<button class="branch-pill ${active ? "active" : ""}" data-branch-filter="${escapeHtml(
          b
        )}" aria-pressed="${active}" type="button"><span class="branch-check" aria-hidden="true">${CHECK_SVG}</span><span>${escapeHtml(
          b
        )}</span></button>`;
      }),
    ].join("");

    const items = isAll ? list : list.filter((p) => selected.has(p.branchId));
    return {
      items,
      html: `<div class="branch-pills" role="group" aria-label="Filter by branch">${pillsHtml}</div>`,
    };
  }

  function renderBranchWorkspace() {
    const branch = state.branchMap.get(state.branchId);
    const sems = branchSemesters(state.branchId);

    if (sems.length === 0) {
      els.contentArea.innerHTML = `<div class="empty-box">No papers archived in ${escapeHtml(branch.name)} yet</div>`;
      return;
    }

    if (state.sem !== null && !sems.includes(state.sem)) {
      state.sem = null;
    }

    // Mode 0: Branch Semester Folders Grid (physical tab shoulder + peeking paper edge)
    if (state.sem === null) {
      const folderCards = sems
        .map((s, idx) => {
          const ownSem = branchPapers(state.branchId).filter((p) => p.semester === s);
          const otherSem = getOtherBranchPapers(state.branchId, s);
          const subCount = new Set(ownSem.map((p) => p.subject)).size;
          const sharedSubCount = new Set(otherSem.map((p) => p.mappedSubject || p.subject)).size;
          const indexText = s > 0 ? String(s).padStart(2, "0") : "MISC";
          const subLine =
            ownSem.length > 0
              ? `${subCount} subject${subCount === 1 ? "" : "s"} · ${ownSem.length} paper${ownSem.length === 1 ? "" : "s"}`
              : `${sharedSubCount} shared subject${sharedSubCount === 1 ? "" : "s"} · ${otherSem.length} papers`;
          const footHtml =
            ownSem.length > 0 && otherSem.length > 0
              ? renderSourceStackMini(otherSem, `+${otherSem.length}`)
              : ownSem.length === 0
              ? renderSourceStackMini(otherSem, "Shared")
              : `<span class="sem-folder-note">${escapeHtml(`${branch.shortCode} archive`)}</span>`;

          return `
            <button class="sem-folder" data-sem-folder="${s}" style="--stagger:${Math.min(idx, 5)}" type="button">
              <span class="sem-folder-sheets" aria-hidden="true">
                <span class="sem-folder-sheet sem-folder-sheet-a"></span>
                <span class="sem-folder-sheet sem-folder-sheet-b"></span>
              </span>
              <div>
                <div class="sem-folder-head">
                  <span class="sem-folder-icon" aria-hidden="true">${FOLDER_SVG}</span>
                  <span class="sem-folder-index">${indexText}</span>
                </div>
                <div class="sem-folder-title">${escapeHtml(semLabel(s))}</div>
                <div class="sem-folder-sub">${escapeHtml(subLine)}</div>
              </div>
              <div class="sem-folder-foot">
                ${footHtml}
                <span class="sem-folder-arrow">${ARROW_SVG}</span>
              </div>
            </button>
          `;
        })
        .join("");

      els.contentArea.innerHTML = `<div class="sem-folders-grid">${folderCards}</div>`;
      return;
    }

    const sem = state.sem;
    const own = branchPapers(state.branchId).filter((p) => p.semester === sem);
    const other = getOtherBranchPapers(state.branchId, sem);

    const coreBySubj = new Map();
    for (const p of own) {
      if (!coreBySubj.has(p.subject)) coreBySubj.set(p.subject, []);
      coreBySubj.get(p.subject).push(p);
    }
    const coreSubjects = [...coreBySubj.keys()].sort((a, b) => a.localeCompare(b));

    const otherBySubj = new Map();
    for (const p of other) {
      const subj = p.mappedSubject || p.subject;
      if (!otherBySubj.has(subj)) otherBySubj.set(subj, []);
      otherBySubj.get(subj).push(p);
    }
    const otherSubjects = [...otherBySubj.keys()].sort((a, b) => a.localeCompare(b));

    if (state.inOther && other.length === 0) {
      state.inOther = false;
      state.viewAll = false;
      state.subject = null;
    } else if (state.inOther && state.subject && !otherBySubj.has(state.subject)) {
      state.subject = null;
    } else if (!state.inOther && state.subject && !coreBySubj.has(state.subject)) {
      state.subject = null;
    }

    // Mode 1: Branch Semester Overview (2-column hairline-ruled subject ledger)
    if (!state.subject && !state.viewAll && !state.inOther) {
      const coreKeys = new Set(own.map((p) => p.canonicalKey).filter(Boolean));
      const extraFirstYearSubjs =
        sem <= 2
          ? otherSubjects.filter((subj) => {
              const sample = otherBySubj.get(subj)[0];
              return !coreBySubj.has(subj) && !(sample && sample.canonicalKey && coreKeys.has(sample.canonicalKey));
            })
          : [];

      const officialCoreSubjs = coreSubjects.filter((s) =>
        coreBySubj.get(s).some((p) => p.tier !== "elective")
      );
      const electiveSubjs = coreSubjects.filter(
        (s) => !coreBySubj.get(s).some((p) => p.tier !== "elective")
      );
      const splitElectives =
        officialCoreSubjs.length > 0 &&
        electiveSubjs.length > 0 &&
        coreSubjects.length > 8;
      const primarySubjs = splitElectives ? officialCoreSubjs : coreSubjects;
      const primaryCountLabel = splitElectives
        ? `${officialCoreSubjs.length} core subject${officialCoreSubjs.length === 1 ? "" : "s"}`
        : `${coreSubjects.length} subject${coreSubjects.length === 1 ? "" : "s"}`;
      const electivesHtml = splitElectives
        ? `<div class="electives-block">
            <button class="electives-toggle" id="toggleElectivesBtn" type="button" aria-expanded="${state.showElectives ? "true" : "false"}">
              <span>Electives, specializations &amp; legacy (${electiveSubjs.length})</span>
              <span class="electives-toggle-state">${state.showElectives ? "Hide" : "Show"}</span>
            </button>
            ${
              state.showElectives
                ? `<div class="subject-ledger">${electiveSubjs
                    .map((s, idx) => renderSubjectRow(s, coreBySubj.get(s), idx, "core"))
                    .join("")}</div>`
                : ""
            }
          </div>`
        : "";

      const coreSectionHtml =
        coreSubjects.length > 0
          ? `<section class="section-block">
              <div class="section-head">
                <h2 class="section-title">${escapeHtml(branch.id)} Subjects</h2>
                <div class="section-right">
                  <span class="section-meta">${primaryCountLabel}</span>
                  <button class="section-link-btn" data-open-all="core" type="button">View all (${own.length}) ${ARROW_SVG}</button>
                </div>
              </div>
              <div class="subject-ledger">${primarySubjs.map((s, idx) => renderSubjectRow(s, coreBySubj.get(s), idx, "core")).join("")}</div>
              ${electivesHtml}
            </section>`
          : extraFirstYearSubjs.length > 0
          ? `<div class="empty-box empty-compact">No branch-specific ${semShort(sem)} papers archived for ${escapeHtml(branch.name)} yet; shared first-year subjects are below.</div>`
          : `<div class="empty-box">No papers archived for ${escapeHtml(branch.name)} in ${semShort(sem)} yet</div>`;

      const sharedFirstYearHtml =
        extraFirstYearSubjs.length > 0
          ? `<section class="section-block">
              <div class="section-head">
                <h2 class="section-title is-shared">Shared ${semShort(sem)} Subjects</h2>
                <span class="section-meta">${extraFirstYearSubjs.length} subjects</span>
              </div>
              <div class="subject-ledger">${extraFirstYearSubjs.map((s, idx) => renderSubjectRow(s, otherBySubj.get(s), idx, "other")).join("")}</div>
            </section>`
          : "";

      els.contentArea.innerHTML = `<div class="sections-stack">${coreSectionHtml}${sharedFirstYearHtml}</div>`;
      return;
    }

    // Mode 2: Opened "other" folder directly -> Shared subject ledger
    if (state.inOther && !state.subject && !state.viewAll) {
      els.contentArea.innerHTML = `
        <div class="section-head">
          <span class="section-meta">${otherSubjects.length} shared subjects</span>
          <button class="section-link-btn" data-open-all="other" type="button">View all (${other.length}) ${ARROW_SVG}</button>
        </div>
        <div class="subject-ledger">${otherSubjects.map((s, idx) => renderSubjectRow(s, otherBySubj.get(s), idx, "other")).join("")}</div>
      `;
      return;
    }

    // Mode 3: PDF View (Streamlined single toolbar + calm flat PDF tiles)
    const activeSubjectMap = state.inOther ? otherBySubj : coreBySubj;
    const activeSubjects = state.inOther ? otherSubjects : coreSubjects;
    const scopeTotal = state.inOther ? other.length : own.length;

    let scopeToggleHtml = "";
    if (state.subject) {
      const ownCount = coreBySubj.has(state.subject) ? coreBySubj.get(state.subject).length : 0;
      const extraCount = otherBySubj.has(state.subject) ? otherBySubj.get(state.subject).length : 0;
      if (ownCount > 0 || extraCount > 0) {
        scopeToggleHtml = `<div class="scope-switch" role="group" aria-label="Paper source">`;
        if (ownCount > 0) {
          scopeToggleHtml += `
            <button class="scope-switch-btn ${!state.inOther ? "active" : ""}" data-pick-scope="core" type="button">
              <span>Branch Papers</span>
              <span class="scope-switch-count">${ownCount}</span>
            </button>
          `;
        }
        if (extraCount > 0) {
          scopeToggleHtml += `
            <button class="scope-switch-btn ${state.inOther ? "active" : ""}" data-pick-scope="other" type="button">
              <span>Other Branches</span>
              <span class="scope-switch-count">${extraCount}</span>
            </button>
          `;
        }
        scopeToggleHtml += `</div>`;
      }
    } else {
      scopeToggleHtml = `
        <div class="scope-switch" role="group" aria-label="Paper source">
          <button class="scope-switch-btn ${!state.inOther ? "active" : ""}" data-pick-scope="core" type="button">
            <span>${escapeHtml(branch.id)}</span>
            <span class="scope-switch-count">${own.length}</span>
          </button>
          ${
            other.length > 0
              ? `<button class="scope-switch-btn ${state.inOther ? "active" : ""}" data-pick-scope="other" type="button">
                  <span>Other Branches</span>
                  <span class="scope-switch-count">${other.length}</span>
                </button>`
              : ""
          }
        </div>
      `;
    }

    let activeList = [];
    let sourceFilterHtml = "";

    if (state.inOther) {
      activeList = state.subject ? [...otherBySubj.get(state.subject)] : [...other];
      activeList.sort((a, b) => b.year.localeCompare(a.year));
      const filtered = applyBranchFilterPills(activeList);
      activeList = filtered.items;
      sourceFilterHtml = filtered.html;
    } else {
      activeList = state.subject ? [...coreBySubj.get(state.subject)] : [...own];
      activeList.sort((a, b) => a.subject.localeCompare(b.subject) || b.year.localeCompare(a.year));
    }

    const viewAllPillsHtml =
      !state.subject && activeSubjects.length > 1
        ? `<div class="subject-pills" role="group" aria-label="Filter by subject">
            <button class="subj-pill ${state.subject === null ? "active" : ""}" data-pick-subject="" type="button">
              <span>All</span><span class="subj-pill-count">${scopeTotal}</span>
            </button>
            ${activeSubjects
              .map(
                (subj) => `
              <button class="subj-pill ${state.subject === subj ? "active" : ""}" data-pick-subject="${escapeHtml(subj)}" type="button">
                <span>${escapeHtml(subj)}</span><span class="subj-pill-count">${activeSubjectMap.get(subj).length}</span>
              </button>`
              )
              .join("")}
          </div>`
        : "";

    const toolbarHtml = `
      <div class="streamlined-bar">
        <div class="streamlined-left">
          ${scopeToggleHtml}
          ${sourceFilterHtml}
        </div>
        <span class="pane-count">${activeList.length} paper${activeList.length === 1 ? "" : "s"}</span>
      </div>
    `;

    const paneBodyHtml =
      activeList.length > 0
        ? renderPaperCards(activeList, state.branchId)
        : `<div class="empty-box empty-compact">No papers matched this selection.</div>`;

    els.contentArea.innerHTML = `${toolbarHtml}${viewAllPillsHtml}${paneBodyHtml}`;
  }

  function scoreSearchMatch(p, q) {
    if (p._subjLower === q) return 0;
    if (p._subjLower && p._subjLower.startsWith(q)) return 1;
    if (p._subjLower && p._subjLower.includes(q)) return 2;
    if (p._codeLower && p._codeLower.includes(q)) return 3;
    if (p._titleLower && p._titleLower.includes(q)) return 4;
    return 5;
  }

  function renderSearchResults() {
    const q = state.query.trim().toLowerCase();
    const dept = state.deptId ? getDept(state.deptId) : null;
    const deptIds = dept ? new Set(dept.ids) : null;

    let scopedPool = state.papers;
    if (!state.searchAllBranches) {
      if (state.branchId) {
        scopedPool = branchPapers(state.branchId);
      } else if (deptIds) {
        scopedPool = state.papers.filter((p) => deptIds.has(p.branchId));
      }
    }

    let list = scopedPool.filter((p) => (p._searchText || "").includes(q));
    list.sort((a, b) => scoreSearchMatch(a, q) - scoreSearchMatch(b, q) || b.year.localeCompare(a.year));

    const filtered = applyBranchFilterPills(list);
    const branchPillsHtml = filtered.html;
    list = filtered.items;

    const headHtml = `
      <div class="streamlined-bar">
        <div class="streamlined-left">
          <button class="back-btn" id="clearSearchBack" type="button">${BACK_SVG}<span>Back</span></button>
          ${branchPillsHtml}
        </div>
        <span class="pane-count">${list.length} match${list.length === 1 ? "" : "es"}</span>
      </div>
    `;

    if (list.length === 0) {
      els.contentArea.innerHTML = `${headHtml}<div class="empty-box">No papers matched "${escapeHtml(state.query.trim())}"</div>`;
      announce(`No papers matched ${state.query.trim()}`);
      return;
    }

    const visible = list.slice(0, state.searchLimit);
    const moreBtn =
      list.length > visible.length
        ? `<div class="search-more-row"><button class="btn-secondary" id="showMoreSearchBtn" type="button">Show more (${list.length - visible.length} remaining)</button></div>`
        : "";
    els.contentArea.innerHTML = `${headHtml}${renderPaperCards(visible, state.branchId)}${moreBtn}`;
    announce(
      `${list.length} match${list.length === 1 ? "" : "es"}${
        state.branchFilters.length ? ` filtered by ${state.branchFilters.join(", ")}` : ""
      }`
    );
  }

  function getRouteDepth() {
    if (state.page === "about") return 1;
    if (state.query.trim()) return 5;
    if (state.branchId) {
      if (state.subject || state.inOther || state.viewAll) return 4;
      if (state.sem !== null) return 3;
      return 2;
    }
    if (state.deptId) return 1;
    return 0;
  }

  const ALL_TRANSITION_CLASSES = [
    "is-leaving-forward",
    "is-leaving-back",
    "is-leaving-fade",
    "is-entering",
    "is-entering-forward",
    "is-entering-back",
    "is-entering-fade",
  ];

  function clearTransitionClasses(el) {
    if (!el || !el.classList) return;
    el.classList.remove(...ALL_TRANSITION_CLASSES);
  }

  // Zero-blink directional transition (React Bits AnimatedContent easing, GPU transform + opacity only)
  function transitionView(updateFn, opts = {}) {
    const { headerToo = true, scrollTop = false, animate = true } = opts;
    const prevDepth = getRouteDepth();
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const realDom = typeof els.contentArea.offsetWidth === "number";

    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    const seq = ++transitionSeq;

    if (!animate || reduced || !realDom || typeof window.requestAnimationFrame !== "function") {
      if (updateFn) updateFn();
      if (scrollTop) window.scrollTo({ top: 0, behavior: "auto" });
      clearTransitionClasses(els.contentArea);
      if (els.headerCopy) clearTransitionClasses(els.headerCopy);
      render();
      return;
    }

    // Peek direction cleanly without visual flicker
    const leaveStart = () => {
      if (updateFn) updateFn();
      const nextDepth = getRouteDepth();
      const dir =
        nextDepth > prevDepth ? "forward" : nextDepth < prevDepth ? "back" : "fade";

      if (scrollTop) {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      render();

      clearTransitionClasses(els.contentArea);
      if (headerToo && els.headerCopy) clearTransitionClasses(els.headerCopy);
      // Synchronous reflow commits the invisible starting state before animating in (zero flash)
      void els.contentArea.offsetWidth;
      els.contentArea.style.transform = "";
      els.contentArea.style.transition = "";
      els.contentArea.classList.add("is-entering", `is-entering-${dir}`);
      if (headerToo && els.headerCopy) {
        els.headerCopy.classList.add("is-entering", `is-entering-${dir}`);
      }
    };

    // Short exit fade so old view glides out smoothly before new view replaces it
    const leaveDir = prevDepth > 0 && !opts.forwardHint ? "fade" : "forward";
    clearTransitionClasses(els.contentArea);
    els.contentArea.classList.add(`is-leaving-${leaveDir}`);
    if (headerToo && els.headerCopy) {
      clearTransitionClasses(els.headerCopy);
      els.headerCopy.classList.add(`is-leaving-${leaveDir}`);
    }

    transitionTimer = setTimeout(() => {
      transitionTimer = null;
      if (seq !== transitionSeq) return;
      leaveStart();
    }, 115);
  }

  // Touch Swipe-Right-to-Go-Back (adapted from React Bits SwipeRow hysteresis + rubber-band physics)
  function initSwipeBack() {
    const host = els.mainContent;
    if (!host || typeof host.addEventListener !== "function") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const HYST = 12;
    const THRESHOLD = 84;
    const FLICK_VEL = 110;
    const RUBBER = (o, dim, c) => (o * dim * c) / (dim + c * Math.abs(o));

    let tracking = false;
    let engaged = false;
    let startX = 0;
    let startY = 0;
    let startT = 0;
    let curDx = 0;

    host.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        if (getRouteDepth() === 0) return;
        if (els.pdfModal && !els.pdfModal.classList.contains("hidden")) return;
        const t = e.target;
        if (
          t &&
          typeof t.closest === "function" &&
          t.closest(".branch-pills, .subject-pills, input, textarea, select, iframe")
        ) {
          return;
        }
        tracking = true;
        engaged = false;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startT = Date.now();
        curDx = 0;
      },
      { passive: true }
    );

    host.addEventListener(
      "touchmove",
      (e) => {
        if (!tracking || !e.touches || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        if (!engaged) {
          if (Math.abs(dy) > Math.abs(dx) * 0.72 && Math.abs(dy) > 8) {
            tracking = false;
            return;
          }
          if (dx > HYST) {
            engaged = true;
            els.contentArea.style.transition = "none";
          } else if (dx < -HYST) {
            tracking = false;
            return;
          } else {
            return;
          }
        }
        curDx = Math.max(0, dx);
        const damped = RUBBER(curDx, 260, 0.55);
        els.contentArea.style.transform = `translate3d(${damped.toFixed(1)}px, 0, 0)`;
        els.contentArea.style.opacity = `${Math.max(0.55, 1 - damped / 260).toFixed(2)}`;
      },
      { passive: true }
    );

    const endSwipe = () => {
      if (!tracking) return;
      tracking = false;
      if (!engaged) return;
      engaged = false;
      const elapsed = Math.max(1, Date.now() - startT);
      const vel = (curDx / elapsed) * 1000;
      if (curDx >= THRESHOLD || (curDx > 36 && vel >= FLICK_VEL)) {
        els.contentArea.style.opacity = "";
        els.contentArea.style.transform = "";
        els.contentArea.style.transition = "";
        goUpOneLevel();
      } else {
        els.contentArea.style.transition =
          "transform 240ms cubic-bezier(0.23, 1, 0.32, 1), opacity 200ms cubic-bezier(0.23, 1, 0.32, 1)";
        els.contentArea.style.transform = "translate3d(0, 0, 0)";
        els.contentArea.style.opacity = "";
        setTimeout(() => {
          els.contentArea.style.transition = "";
          els.contentArea.style.transform = "";
        }, 250);
      }
    };

    host.addEventListener("touchend", endSwipe, { passive: true });
    host.addEventListener("touchcancel", endSwipe, { passive: true });
  }

  function renderAbout() {
    els.contentArea.innerHTML = `
      <article class="about-page-shell">
        <div class="about-top-action">
          <button type="button" class="back-btn" id="aboutBackBtn">${BACK_SVG}<span>Back to departments</span></button>
        </div>

        <h1 class="about-hero-title">Built for uninterrupted YMCA exam preparation</h1>

        <p class="about-lead-para">
          Designed for B.Tech students at J.C. Bose University of Science and Technology, YMCA, this archive organizes previous year examination papers into a calm, structured workspace built for high-pressure revision. After watching university repositories go offline right before semester exams, the goal shifted to maintaining an independent, fast-loading collection arranged the way students prepare: from engineering department and branch down to semester folders, core subjects, and shared first-year papers. Every PDF previews and downloads directly without sign-ins, clutter, or external portal dependencies, keeping essential study material reliably within reach whenever it matters most.
        </p>

        <div class="about-facts-row">
          <span class="about-fact">13 B.Tech Branches</span>
          <span class="about-fact">Semesters 1–8</span>
          <span class="about-fact">Offline-Ready PDFs</span>
        </div>

        <div class="about-signoff">
          <span class="about-credit">Crafted &amp; maintained by Pushkar Kataria</span>
          <span class="about-detail" translate="no">JCBOSEUST YMCA · Independent Student Initiative</span>
        </div>
      </article>
    `;
  }

  function render() {
    renderHeader();
    if (state.page === "about") {
      renderAbout();
      return;
    }
    if (state.query.trim()) {
      renderSearchResults();
      return;
    }
    if (state.branchId) {
      renderBranchWorkspace();
      return;
    }
    if (state.deptId) {
      renderDepartment();
      return;
    }
    renderHome();
  }

  function openPreview(paper) {
    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    lastFocusedEl = document.activeElement;
    const href = encodePath(paper.path);
    els.modalTitle.textContent = paper.subject;
    els.modalSubtitle.textContent = `${paper.branchId} · ${semShort(paper.semester)} · ${paper.year}`;
    els.modalOpenTab.href = href;
    els.modalDownload.href = href;
    els.modalDownload.setAttribute("download", paper.filename);
    els.pdfFrame.src = href;
    els.pdfModal.classList.remove("is-closing");
    els.pdfModal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    if (els.modalClose && typeof els.modalClose.focus === "function") {
      els.modalClose.focus();
    }
    announce(`Opened preview for ${paper.subject}`);
  }

  function closePreview() {
    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    const finish = () => {
      modalCloseTimer = null;
      els.pdfModal.classList.remove("is-closing");
      els.pdfModal.classList.add("hidden");
      document.body.classList.remove("modal-open");
      els.pdfFrame.src = "";
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
      lastFocusedEl = null;
    };
    if (typeof window.requestAnimationFrame === "function" && !els.pdfModal.classList.contains("hidden")) {
      els.pdfModal.classList.add("is-closing");
      modalCloseTimer = setTimeout(finish, 140);
      return;
    }
    finish();
  }

  function openAbout() {
    if (state.page === "about") return;
    transitionView(
      () => {
        state.page = "about";
        state.query = "";
        state.searchOpen = false;
        els.searchInput.value = "";
        syncHash();
      },
      { headerToo: true, scrollTop: true }
    );
  }

  function goHome() {
    transitionView(
      () => {
        state.page = "home";
        state.deptId = null;
        state.branchId = null;
        state.sem = null;
        state.inOther = false;
        state.viewAll = false;
        state.showElectives = false;
        state.subject = null;
        state.branchFilters = [];
        state.query = "";
        state.searchOpen = false;
        state.searchAllBranches = false;
        els.searchInput.value = "";
        syncHash();
      },
      { headerToo: true, scrollTop: true }
    );
  }

  function openDept(deptId) {
    if (!getDept(deptId)) return;
    transitionView(
      () => {
        state.page = "home";
        state.query = "";
        state.searchOpen = false;
        els.searchInput.value = "";
        state.deptId = deptId;
        state.branchId = null;
        state.sem = null;
        state.inOther = false;
        state.viewAll = false;
        state.showElectives = false;
        state.subject = null;
        state.branchFilters = [];
        state.searchAllBranches = false;
        syncHash();
      },
      { headerToo: true, scrollTop: true }
    );
  }

  function openBranch(bId) {
    if (!state.branchMap.has(bId) || bId === "Common") return;
    transitionView(
      () => {
        state.page = "home";
        state.query = "";
        state.searchOpen = false;
        els.searchInput.value = "";
        const dept = getDeptForBranch(bId);
        state.deptId = dept ? dept.id : null;
        state.branchId = bId;
        state.sem = null;
        state.inOther = false;
        state.viewAll = false;
        state.showElectives = false;
        state.subject = null;
        state.branchFilters = [];
        state.searchAllBranches = false;
        syncHash();
      },
      { headerToo: true, scrollTop: true }
    );
  }

  function resetToSemOverview() {
    transitionView(
      () => {
        state.inOther = false;
        state.viewAll = false;
        state.showElectives = false;
        state.subject = null;
        state.branchFilters = [];
        syncHash();
      },
      { headerToo: true, scrollTop: true }
    );
  }

  function goUpOneLevel() {
    if (state.page === "about") {
      goHome();
      return;
    }
    if (state.query.trim()) {
      transitionView(
        () => {
          state.query = "";
          state.searchOpen = false;
          state.branchFilters = [];
          els.searchInput.value = "";
        },
        { headerToo: true, scrollTop: false }
      );
      return;
    }
    if (state.branchId) {
      if (state.subject || state.inOther || state.viewAll) {
        resetToSemOverview();
      } else if (state.sem !== null) {
        openBranch(state.branchId);
      } else if (state.deptId) {
        openDept(state.deptId);
      } else {
        goHome();
      }
      return;
    }
    if (state.deptId) goHome();
  }

  function bindEvents() {
    [els.brandHome, els.navDepartments, els.footerDepartments].forEach((el) => {
      if (el) {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          goHome();
        });
      }
    });

    [els.navAbout, els.footerAbout, els.mobAboutBtn].forEach((el) => {
      if (el) {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          openAbout();
        });
      }
    });

    const openSearchView = () => {
      if (state.page === "about") {
        transitionView(
          () => {
            state.page = "home";
            state.searchOpen = true;
            syncHash();
          },
          { headerToo: true, scrollTop: true }
        );
        setTimeout(() => {
          if (els.searchInput && typeof els.searchInput.focus === "function") els.searchInput.focus();
        }, 160);
        return;
      }
      state.searchOpen = true;
      renderHeader();
      els.searchInput.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    els.navSearchFocus.addEventListener("click", openSearchView);

    if (els.mobBackBtn) {
      els.mobBackBtn.addEventListener("click", () => {
        if (!els.mobBackBtn.disabled) goUpOneLevel();
      });
    }
    if (els.mobDeptsBtn) {
      els.mobDeptsBtn.addEventListener("click", (e) => {
        e.preventDefault();
        goHome();
      });
    }
    if (els.mobSearchBtn) {
      els.mobSearchBtn.addEventListener("click", openSearchView);
    }

    els.searchClearBtn.addEventListener("click", () => {
      clearTimeout(searchDebounceTimer);
      state.query = "";
      state.branchFilters = [];
      els.searchInput.value = "";
      render();
      els.searchInput.focus();
    });

    els.searchScopeBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-scope]");
      if (!btn) return;
      state.searchAllBranches = btn.dataset.scope === "all";
      state.branchFilters = [];
      state.searchLimit = 90;
      render();
    });

    els.crumbRow.addEventListener("click", (e) => {
      if (e.target.closest("#crumbBackBtn")) {
        goUpOneLevel();
      } else if (e.target.closest("#topBackHome")) {
        goHome();
      } else if (e.target.closest("#topBackDept") && state.deptId) {
        openDept(state.deptId);
      } else if (e.target.closest("#topBackBranch") && state.branchId) {
        openBranch(state.branchId);
      } else if (e.target.closest("#topBackSem") || e.target.closest("#wsBackSem")) {
        resetToSemOverview();
      }
    });

    els.contentArea.addEventListener("click", (e) => {
      if (e.target.closest("#aboutBackBtn")) {
        goHome();
        return;
      }
      if (e.target.closest("#clearSearchBack")) {
        transitionView(
          () => {
            state.query = "";
            state.searchOpen = false;
            state.branchFilters = [];
            els.searchInput.value = "";
          },
          { headerToo: true, scrollTop: false }
        );
        return;
      }

      const dCard = e.target.closest("[data-dept-card]");
      if (dCard) {
        spawnBentoRipple(dCard, e.clientX, e.clientY);
        openDept(dCard.dataset.deptCard);
        return;
      }

      const bCard = e.target.closest("[data-branch-card]");
      if (bCard) {
        spawnBentoRipple(bCard, e.clientX, e.clientY);
        openBranch(bCard.dataset.branchCard);
        return;
      }

      if (e.target.closest("#toggleElectivesBtn")) {
        transitionView(
          () => {
            state.showElectives = !state.showElectives;
          },
          { headerToo: false, scrollTop: false }
        );
        return;
      }

      if (e.target.closest("#openOtherFolderBtn")) {
        transitionView(
          () => {
            state.inOther = true;
            state.viewAll = false;
            state.subject = null;
            state.branchFilters = [];
            syncHash();
          },
          { headerToo: true, scrollTop: true }
        );
        return;
      }

      const openSubj = e.target.closest("[data-open-subject]");
      if (openSubj) {
        transitionView(
          () => {
            state.inOther = openSubj.dataset.openScope === "other";
            state.viewAll = false;
            state.subject = openSubj.dataset.openSubject;
            state.branchFilters = [];
            syncHash();
          },
          { headerToo: true, scrollTop: true }
        );
        return;
      }

      const openAllBtn = e.target.closest("[data-open-all]");
      if (openAllBtn) {
        transitionView(
          () => {
            state.inOther = openAllBtn.dataset.openAll === "other";
            state.viewAll = true;
            state.subject = null;
            state.branchFilters = [];
            syncHash();
          },
          { headerToo: true, scrollTop: true }
        );
        return;
      }

      const semFolder = e.target.closest("[data-sem-folder]");
      if (semFolder) {
        const nextSem = Number(semFolder.dataset.semFolder);
        transitionView(
          () => {
            state.sem = nextSem;
            state.inOther = false;
            state.viewAll = false;
            state.showElectives = false;
            state.subject = null;
            state.branchFilters = [];
            syncHash();
          },
          { headerToo: true, scrollTop: true }
        );
        return;
      }

      const scopeBtn = e.target.closest("[data-pick-scope]");
      if (scopeBtn) {
        const nextOther = scopeBtn.dataset.pickScope === "other";
        if (state.inOther !== nextOther) {
          transitionView(
            () => {
              state.inOther = nextOther;
              state.viewAll = !state.subject;
              state.branchFilters = [];
              syncHash();
            },
            { headerToo: true, scrollTop: false }
          );
        }
        return;
      }

      const subjPill = e.target.closest("[data-pick-subject]");
      if (subjPill) {
        const chosen = subjPill.dataset.pickSubject || null;
        transitionView(
          () => {
            state.subject = chosen;
            state.viewAll = !chosen;
            state.branchFilters = [];
            syncHash();
          },
          { headerToo: true, scrollTop: false }
        );
        return;
      }

      const filterBtn = e.target.closest("[data-branch-filter]");
      if (filterBtn) {
        const picked = filterBtn.dataset.branchFilter;
        transitionView(
          () => {
            if (picked === "all") {
              state.branchFilters = [];
            } else if (state.branchFilters.includes(picked)) {
              state.branchFilters = state.branchFilters.filter((b) => b !== picked);
            } else {
              state.branchFilters = [...state.branchFilters, picked];
            }
          },
          { headerToo: false, scrollTop: false, animate: false }
        );
        return;
      }

      if (e.target.closest("#showMoreSearchBtn")) {
        state.searchLimit += 90;
        render();
        return;
      }

      const prevBtn = e.target.closest(".preview-btn");
      if (prevBtn) {
        const paper = state.papers.find((p) => p.id === prevBtn.dataset.id);
        if (paper) openPreview(paper);
      }
    });

    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      state.searchLimit = 90;
      state.branchFilters = [];
      clearTimeout(searchDebounceTimer);
      if (!state.query.trim()) {
        render();
        return;
      }
      searchDebounceTimer = setTimeout(() => {
        render();
      }, 55);
    });

    els.searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        clearTimeout(searchDebounceTimer);
        state.query = els.searchInput.value;
        state.searchLimit = 90;
        render();
      }
    });

    window.addEventListener("popstate", () => {
      transitionView(() => loadFromHash(), { headerToo: true, scrollTop: true });
    });

    els.modalClose.addEventListener("click", closePreview);
    els.pdfModal.addEventListener("click", (e) => {
      if (e.target === els.pdfModal) closePreview();
    });

    document.addEventListener("keydown", (e) => {
      const modalOpen = !els.pdfModal.classList.contains("hidden");
      if (modalOpen && e.key === "Tab") {
        const focusables = [els.modalOpenTab, els.modalDownload, els.modalClose].filter(Boolean);
        if (focusables.length > 0) {
          const idx = focusables.indexOf(document.activeElement);
          if (e.shiftKey && idx <= 0) {
            e.preventDefault();
            focusables[focusables.length - 1].focus();
          } else if (!e.shiftKey && (idx === -1 || idx === focusables.length - 1)) {
            e.preventDefault();
            focusables[0].focus();
          }
        }
        return;
      }
      const tag = document.activeElement ? document.activeElement.tagName : "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "/" && !typing && !modalOpen) {
        e.preventDefault();
        state.searchOpen = true;
        renderHeader();
        els.searchInput.focus();
      } else if (e.key === "Escape") {
        if (modalOpen) {
          closePreview();
        } else if (state.searchOpen && !state.query.trim()) {
          state.searchOpen = false;
          renderHeader();
        }
      }
    });
  }

  async function init() {
    bindEvents();
    initSwipeBack();
    try {
      const res = await fetch("/data/papers.json");
      const data = await res.json();
      state.branches = data.branches || [];
      state.branchMap = new Map(state.branches.map((b) => [b.id, b]));
      state.papers = data.papers || [];
      buildIndexes();
      loadFromHash();
      document.body.classList.add("is-initial-load");
      render();
      setTimeout(() => document.body.classList.remove("is-initial-load"), 550);
    } catch {
      els.contentArea.innerHTML = `<div class="empty-box">Failed to load data/papers.json. Start the local server with <code>python3 server.py</code>.</div>`;
    }
  }

  init();
})();
