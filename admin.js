(() => {
  const ADMIN_TOKEN_KEY = "ymca-pyq-admin-token";
  let lastFocusedEl = null;

  const state = {
    branches: [],
    papers: [],
    token: sessionStorage.getItem(ADMIN_TOKEN_KEY) || "",
    unlocked: false,
    tab: "upload",
    selectedFile: null,
    confirmDeleteId: null,
  };

  const els = {
    adminLockBtn: document.getElementById("adminLockBtn"),
    adminLoginForm: document.getElementById("adminLoginForm"),
    adminPassInput: document.getElementById("adminPassInput"),
    adminLoginFeedback: document.getElementById("adminLoginFeedback"),
    adminStudio: document.getElementById("adminStudio"),
    adminUploadForm: document.getElementById("adminUploadForm"),
    adminManagePanel: document.getElementById("adminManagePanel"),
    adminPassForm: document.getElementById("adminPassForm"),
    pdfDropzone: document.getElementById("pdfDropzone"),
    pdfFileInput: document.getElementById("pdfFileInput"),
    dropzoneCopy: document.getElementById("dropzoneCopy"),
    dropzoneMeta: document.getElementById("dropzoneMeta"),
    uploadBranch: document.getElementById("uploadBranch"),
    uploadSemester: document.getElementById("uploadSemester"),
    uploadSubject: document.getElementById("uploadSubject"),
    subjectSuggestions: document.getElementById("subjectSuggestions"),
    uploadYear: document.getElementById("uploadYear"),
    uploadCode: document.getElementById("uploadCode"),
    uploadTier: document.getElementById("uploadTier"),
    uploadTitle: document.getElementById("uploadTitle"),
    uploadFeedback: document.getElementById("uploadFeedback"),
    uploadSubmitBtn: document.getElementById("uploadSubmitBtn"),
    manageSearchInput: document.getElementById("manageSearchInput"),
    manageFilterScope: document.getElementById("manageFilterScope"),
    adminUploadsList: document.getElementById("adminUploadsList"),
    currentPassInput: document.getElementById("currentPassInput"),
    newPassInput: document.getElementById("newPassInput"),
    passChangeFeedback: document.getElementById("passChangeFeedback"),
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
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function encodePath(p) {
    return p.split("/").map(encodeURIComponent).join("/");
  }

  function formatBytes(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function semShort(s) {
    return s > 0 ? `Sem ${s}` : "Misc";
  }

  async function safeJson(res) {
    try {
      return await res.json();
    } catch {
      return {};
    }
  }

  function showFeedback(el, msg, isError = false, action = null) {
    el.className = `feedback-line ${isError ? "is-error" : "is-ok"}`;
    el.textContent = "";
    const span = document.createElement("span");
    span.textContent = msg;
    el.appendChild(span);
    if (action && action.href && action.label) {
      const a = document.createElement("a");
      a.className = "btn-secondary btn-compact";
      a.href = action.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = action.label;
      el.appendChild(a);
    }
    el.classList.remove("hidden");
  }

  function syncLockView() {
    els.adminLoginForm.classList.toggle("hidden", state.unlocked);
    els.adminStudio.classList.toggle("hidden", !state.unlocked);
    els.adminLockBtn.classList.toggle("hidden", !state.unlocked);
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll("[data-admin-tab]").forEach((el) => {
      const active = el.dataset.adminTab === tab;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });
    els.adminUploadForm.classList.toggle("hidden", tab !== "upload");
    els.adminManagePanel.classList.toggle("hidden", tab !== "manage");
    els.adminPassForm.classList.toggle("hidden", tab !== "settings");
    if (tab === "manage") renderManageList();
  }

  function refreshSubjectSuggestions() {
    const bId = els.uploadBranch.value;
    const sem = Number(els.uploadSemester.value);
    const subjs = new Set(
      state.papers
        .filter((p) => p.branchId === bId && p.semester === sem)
        .map((p) => p.subject)
    );
    if (subjs.size === 0) {
      for (const p of state.papers) {
        if (p.branchId === bId) subjs.add(p.subject);
      }
    }
    els.subjectSuggestions.innerHTML = [...subjs]
      .sort((a, b) => a.localeCompare(b))
      .map((s) => `<option value="${escapeHtml(s)}"></option>`)
      .join("");
  }

  function populateBranches() {
    els.uploadBranch.innerHTML = state.branches
      .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.id)} — ${escapeHtml(b.name)}</option>`)
      .join("");
    els.uploadBranch.value = state.branches.some((b) => b.id === "RAI") ? "RAI" : (state.branches[0]?.id || "");
    els.uploadSemester.value = "5";
    els.uploadYear.value = String(new Date().getFullYear());
    refreshSubjectSuggestions();
  }

  function renderManageList() {
    const scope = els.manageFilterScope.value;
    const q = els.manageSearchInput.value.trim().toLowerCase();
    let pool = scope === "admin" ? state.papers.filter((p) => p.uploadedByAdmin) : state.papers;
    if (q) {
      pool = pool.filter((p) => {
        const hay = `${p.subject} ${p.title} ${p.courseCode} ${p.branchId} ${p.year} ${p.filename}`.toLowerCase();
        return hay.includes(q);
      });
    }
    if (pool.length === 0) {
      els.adminUploadsList.innerHTML = `<div class="empty-box" style="padding: 28px 16px;">${
        scope === "admin"
          ? "No admin-uploaded PDFs yet. Switch filter to All archived papers or upload one above."
          : "No papers matched your filter."
      }</div>`;
      return;
    }

    const visible = pool.slice(0, 80);
    els.adminUploadsList.innerHTML = visible
      .map(
        (p) => `
        <div class="admin-upload-row">
          <div class="admin-upload-info">
            <div class="admin-upload-title">${escapeHtml(p.subject)} · ${escapeHtml(p.filename)}</div>
            <div class="admin-upload-meta">${escapeHtml(p.branchId)} · ${semShort(p.semester)} · ${escapeHtml(p.year)} · ${formatBytes(p.sizeBytes)}</div>
          </div>
          <div class="admin-upload-btns">
            <button class="btn-secondary admin-row-preview" data-id="${escapeHtml(p.id)}" type="button">Preview</button>
            <button class="btn-danger-ghost admin-row-delete" data-delete-id="${escapeHtml(p.id)}" type="button">${
              state.confirmDeleteId === p.id ? "Confirm?" : "Delete"
            }</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  function openPreview(paper) {
    if (!paper || typeof paper.path !== "string" || !paper.path.startsWith("papers/")) return;
    lastFocusedEl = document.activeElement;
    const href = encodePath(paper.path);
    els.modalTitle.textContent = paper.subject;
    els.modalSubtitle.textContent = `${paper.branchId} · ${semShort(paper.semester)} · ${paper.year}`;
    els.modalOpenTab.href = href;
    els.modalDownload.href = href;
    els.modalDownload.setAttribute("download", paper.filename);
    els.pdfFrame.src = href;
    els.pdfModal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    if (els.modalClose && typeof els.modalClose.focus === "function") {
      els.modalClose.focus();
    }
  }

  function closePreview() {
    els.pdfModal.classList.add("hidden");
    document.body.classList.remove("modal-open");
    els.pdfFrame.src = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  function setSelectedPdf(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      showFeedback(els.uploadFeedback, "Please choose a valid .pdf file.", true);
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showFeedback(els.uploadFeedback, "File exceeds the 25 MB upload limit.", true);
      return;
    }
    state.selectedFile = file;
    els.dropzoneCopy.textContent = file.name;
    els.dropzoneMeta.textContent = `${formatBytes(file.size)} · Ready to upload`;
    els.uploadFeedback.classList.add("hidden");
  }

  async function deletePaper(paperId) {
    try {
      const res = await fetch(`/api/admin/papers/${encodeURIComponent(paperId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${state.token}` },
      });
      const data = await safeJson(res);
      if (res.status === 401) {
        state.unlocked = false;
        state.token = "";
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        syncLockView();
        return;
      }
      if (!res.ok || !data.ok) {
        showFeedback(els.uploadFeedback, data.error || "Delete failed", true);
        setTab("upload");
        return;
      }
      state.papers = state.papers.filter((p) => p.id !== paperId);
      state.confirmDeleteId = null;
      renderManageList();
    } catch {
      showFeedback(els.uploadFeedback, "Network error deleting paper.", true);
      setTab("upload");
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => setTab(btn.dataset.adminTab));
    });

    els.uploadBranch.addEventListener("change", refreshSubjectSuggestions);
    els.uploadSemester.addEventListener("change", refreshSubjectSuggestions);
    els.manageSearchInput.addEventListener("input", renderManageList);
    els.manageFilterScope.addEventListener("change", renderManageList);

    els.adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      els.adminLoginFeedback.classList.add("hidden");
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: els.adminPassInput.value }),
        });
        const data = await safeJson(res);
        if (!res.ok || !data.ok) {
          showFeedback(els.adminLoginFeedback, data.error || "Authentication failed", true);
          return;
        }
        state.token = data.token;
        state.unlocked = true;
        sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        els.adminPassInput.value = "";
        syncLockView();
        setTab(state.tab);
      } catch {
        showFeedback(els.adminLoginFeedback, "Server unreachable. Start with python3 server.py.", true);
      }
    });

    els.adminLockBtn.addEventListener("click", async () => {
      if (state.token) {
        try {
          await fetch("/api/admin/logout", {
            method: "POST",
            headers: { Authorization: `Bearer ${state.token}` },
          });
        } catch {}
      }
      state.token = "";
      state.unlocked = false;
      state.confirmDeleteId = null;
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      syncLockView();
    });

    els.pdfDropzone.addEventListener("click", () => els.pdfFileInput.click());
    els.pdfDropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        els.pdfFileInput.click();
      }
    });
    els.pdfDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.pdfDropzone.classList.add("is-dragover");
    });
    els.pdfDropzone.addEventListener("dragleave", () => els.pdfDropzone.classList.remove("is-dragover"));
    els.pdfDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.pdfDropzone.classList.remove("is-dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) setSelectedPdf(e.dataTransfer.files[0]);
    });
    els.pdfFileInput.addEventListener("change", () => {
      if (els.pdfFileInput.files && els.pdfFileInput.files[0]) setSelectedPdf(els.pdfFileInput.files[0]);
    });

    els.adminUploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.selectedFile) {
        showFeedback(els.uploadFeedback, "Please choose or drop a PDF file first.", true);
        return;
      }
      const fd = new FormData();
      fd.append("file", state.selectedFile);
      fd.append("branchId", els.uploadBranch.value);
      fd.append("semester", els.uploadSemester.value);
      fd.append("subject", els.uploadSubject.value.trim());
      fd.append("year", els.uploadYear.value.trim());
      fd.append("courseCode", els.uploadCode.value.trim());
      fd.append("tier", els.uploadTier ? els.uploadTier.value : "core");
      fd.append("title", els.uploadTitle.value.trim());

      els.uploadSubmitBtn.disabled = true;
      els.uploadSubmitBtn.textContent = "Uploading…";
      try {
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${state.token}` },
          body: fd,
        });
        const data = await safeJson(res);
        if (res.status === 401) {
          state.unlocked = false;
          state.token = "";
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          syncLockView();
          return;
        }
        if (!res.ok || !data.ok) {
          showFeedback(els.uploadFeedback, data.error || "Upload failed", true);
          return;
        }
        const p = data.paper;
        state.papers.unshift(p);
        state.selectedFile = null;
        els.pdfFileInput.value = "";
        els.dropzoneCopy.textContent = "Drop a PDF here or click to browse";
        els.dropzoneMeta.textContent = "PDF up to 25 MB";
        els.uploadTitle.value = "";
        refreshSubjectSuggestions();
        let portalLink = null;
        if (p.branchId && p.branchId !== "Common") {
          const portalUrl = p.subject && p.subject.includes("/")
            ? `/branch/${encodeURIComponent(p.branchId)}/sem/${p.semester}?subject=${encodeURIComponent(p.subject)}`
            : `/branch/${encodeURIComponent(p.branchId)}/sem/${p.semester}/${encodeURIComponent(p.subject)}`;
          portalLink = { href: portalUrl, label: "View on portal" };
        }
        showFeedback(
          els.uploadFeedback,
          `Uploaded to ${p.branchId} · ${semShort(p.semester)} · ${p.subject}`,
          false,
          portalLink
        );
      } catch {
        showFeedback(els.uploadFeedback, "Upload request failed.", true);
      } finally {
        els.uploadSubmitBtn.disabled = false;
        els.uploadSubmitBtn.textContent = "Upload paper";
      }
    });

    els.adminUploadsList.addEventListener("click", (e) => {
      const pBtn = e.target.closest(".admin-row-preview");
      if (pBtn) {
        const paper = state.papers.find((p) => p.id === pBtn.dataset.id);
        if (paper) openPreview(paper);
        return;
      }
      const dBtn = e.target.closest(".admin-row-delete");
      if (dBtn) {
        const pid = dBtn.dataset.deleteId;
        if (state.confirmDeleteId === pid) deletePaper(pid);
        else {
          state.confirmDeleteId = pid;
          renderManageList();
        }
      }
    });

    els.adminPassForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await fetch("/api/admin/password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.token}`,
          },
          body: JSON.stringify({
            currentPassword: els.currentPassInput ? els.currentPassInput.value : "",
            newPassword: els.newPassInput.value,
          }),
        });
        const data = await safeJson(res);
        if (res.status === 401 && data.error === "Admin authentication required") {
          state.unlocked = false;
          state.token = "";
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          syncLockView();
          return;
        }
        if (!res.ok || !data.ok) {
          showFeedback(els.passChangeFeedback, data.error || "Could not update passcode", true);
          return;
        }
        state.token = data.token;
        sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        if (els.currentPassInput) els.currentPassInput.value = "";
        els.newPassInput.value = "";
        showFeedback(els.passChangeFeedback, "Admin passcode updated.", false);
      } catch {
        showFeedback(els.passChangeFeedback, "Network error updating passcode.", true);
      }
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
      if (e.key === "Escape" && modalOpen) closePreview();
    });
  }

  async function init() {
    syncLockView();
    bindEvents();
    try {
      const res = await fetch("/data/papers.json");
      const data = await res.json();
      state.branches = data.branches || [];
      state.papers = data.papers || [];
      populateBranches();
    } catch {
      showFeedback(els.adminLoginFeedback, "Failed to load data/papers.json.", true);
    }

    if (state.token) {
      try {
        const res = await fetch("/api/admin/status", { headers: { Authorization: `Bearer ${state.token}` } });
        const st = await res.json();
        state.unlocked = Boolean(st.authenticated);
        if (!state.unlocked) {
          state.token = "";
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        }
        syncLockView();
      } catch {}
    }
  }

  init();
})();
