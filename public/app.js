(() => {
  "use strict";

  const els = {
    tabBtns: document.querySelectorAll(".tab-btn"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    toastStack: document.getElementById("toastStack"),

    connectHero: document.getElementById("connectHero"),
    connectBtn: document.getElementById("connectBtn"),
    accountBar: document.getElementById("accountBar"),
    accountAvatar: document.getElementById("accountAvatar"),
    accountEmail: document.getElementById("accountEmail"),
    folderLabel: document.getElementById("folderLabel"),
    pickFolderBtn: document.getElementById("pickFolderBtn"),
    rescanBtn: document.getElementById("rescanBtn"),
    signOutBtn: document.getElementById("signOutBtn"),

    reauthBanner: document.getElementById("reauthBanner"),
    reauthBtn: document.getElementById("reauthBtn"),
    truncatedBanner: document.getElementById("truncatedBanner"),

    loadingState: document.getElementById("loadingState"),
    loadingText: document.getElementById("loadingText"),

    statsRow: document.getElementById("statsRow"),
    statTotal: document.getElementById("statTotal"),
    statSensitive: document.getElementById("statSensitive"),
    statPublic: document.getElementById("statPublic"),
    statRisk: document.getElementById("statRisk"),
    statRiskLabel: document.getElementById("statRiskLabel"),

    toolbar: document.getElementById("toolbar"),
    searchInput: document.getElementById("searchInput"),
    filterChips: document.getElementById("filterChips"),
    copySummaryBtn: document.getElementById("copySummaryBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),

    fileList: document.getElementById("fileList"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyBody: document.getElementById("emptyBody"),

    themeToggle: document.getElementById("themeToggle"),
    iconSun: document.getElementById("iconSun"),
    iconMoon: document.getElementById("iconMoon"),

    segmentedBtns: document.querySelectorAll(".segmented-btn"),
    encryptFileInput: document.getElementById("encryptFileInput"),
    passphraseField: document.getElementById("passphraseField"),
    encryptPassphrase: document.getElementById("encryptPassphrase"),
    encryptBtn: document.getElementById("encryptBtn"),
    keyRevealCallout: document.getElementById("keyRevealCallout"),
    revealedKey: document.getElementById("revealedKey"),
    copyKeyBtn: document.getElementById("copyKeyBtn"),
    decryptFileInput: document.getElementById("decryptFileInput"),
    decryptSecret: document.getElementById("decryptSecret"),
    decryptBtn: document.getElementById("decryptBtn"),

    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
  };

  const RISK_ICON = {
    high: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9l-8 14A1.5 1.5 0 003.6 20h16.8a1.5 1.5 0 001.3-2.1l-8-14a1.5 1.5 0 00-2.6 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    medium: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>',
    low: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 12.2l2.4 2.4 4.6-4.9"/><circle cx="12" cy="12" r="9"/></svg>',
  };
  const RISK_LABEL = { high: "High risk", medium: "Medium risk", low: "Low risk" };
  const SHARING_LABEL = { anyone: "Anyone with the link", restricted: "Restricted", private: "Only me" };
  const ACTION_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';

  const TOAST_ICON = {
    error: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9l-8 14A1.5 1.5 0 003.6 20h16.8a1.5 1.5 0 001.3-2.1l-8-14a1.5 1.5 0 00-2.6 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    success: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>',
  };

  const HISTORY_ICON = {
    scan: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    encrypt: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
    decrypt: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ============ Toasts ============ */
  function showToast({ type = "info", message, duration = 5000 }) {
    const toast = document.createElement("div");
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `${TOAST_ICON[type] || TOAST_ICON.info}<span>${escapeHtml(message)}</span><button class="toast-close" aria-label="Dismiss">×</button>`;
    els.toastStack.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("is-visible"));

    const remove = () => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 220);
    };
    toast.querySelector(".toast-close").addEventListener("click", remove);
    if (duration > 0) setTimeout(remove, duration);
  }

  /* ============ App state ============ */
  let currentFiles = [];
  let currentFolder = null;
  let activeFilter = "all";
  let searchTerm = "";
  let lastFolderId = null;
  let encryptMode = "passphrase";
  let pickerResolve;
  const pickerReady = new Promise((resolve) => { pickerResolve = resolve; });

  /* ============ Tabs ============ */
  function switchTab(name) {
    els.tabBtns.forEach((b) => {
      const active = b.dataset.tab === name;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    els.tabPanels.forEach((p) => p.classList.toggle("is-active", p.dataset.tabPanel === name));
    if (name === "history") loadHistory();
  }

  /* ============ Session bootstrap ============ */
  async function init() {
    bindEvents();
    applyTheme(localStorage.getItem("driveguard.theme"));

    const params = new URLSearchParams(window.location.search);
    const authError = params.get("auth_error");
    if (authError) {
      showToast({ type: "error", message: authErrorMessage(authError) });
      window.history.replaceState({}, "", window.location.pathname);
    }

    const res = await fetch("/api/session");
    const data = await res.json();
    if (data.connected) {
      showConnected(data.email);
    } else {
      showDisconnected();
    }
  }

  function authErrorMessage(code) {
    if (code === "state_mismatch") return "The connection request looked invalid, so we stopped it. Please try connecting again.";
    if (code === "exchange_failed") return "Google didn't confirm the connection. Please try again.";
    return "Something went wrong connecting to Google: " + code;
  }

  function showConnected(email) {
    els.connectHero.hidden = true;
    els.accountBar.hidden = false;
    els.accountEmail.textContent = email;
    els.accountAvatar.textContent = (email || "?").charAt(0);
    els.reauthBanner.hidden = true;
  }

  function showDisconnected() {
    els.connectHero.hidden = false;
    els.accountBar.hidden = true;
    clearResults();
    els.emptyTitle.textContent = "No folder scanned yet";
    els.emptyBody.textContent = 'Click "Choose folder" above and pick a folder from your Drive.';
    els.emptyState.classList.add("is-visible");
  }

  function clearResults() {
    els.statsRow.hidden = true;
    els.toolbar.hidden = true;
    els.fileList.innerHTML = "";
    els.emptyState.classList.remove("is-visible");
    els.rescanBtn.hidden = true;
    els.truncatedBanner.hidden = true;
  }

  /* ============ Event bindings ============ */
  function bindEvents() {
    els.tabBtns.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    document.querySelectorAll("[data-goto-tab]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab(el.dataset.gotoTab);
      });
    });

    els.connectBtn.addEventListener("click", () => { window.location.href = "/auth/google"; });
    els.reauthBtn.addEventListener("click", () => { window.location.href = "/auth/google"; });

    els.signOutBtn.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST" });
      currentFiles = [];
      currentFolder = null;
      lastFolderId = null;
      showDisconnected();
      showToast({ type: "info", message: "Signed out of Google Drive." });
    });

    els.pickFolderBtn.addEventListener("click", openPicker);
    els.rescanBtn.addEventListener("click", () => {
      if (lastFolderId) runScan(lastFolderId, currentFolder ? currentFolder.name : "folder");
    });

    els.searchInput.addEventListener("input", (e) => {
      searchTerm = e.target.value;
      render();
    });

    els.filterChips.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      activeFilter = chip.dataset.filter;
      [...els.filterChips.children].forEach((c) => c.classList.toggle("is-active", c === chip));
      render();
    });

    els.exportCsvBtn.addEventListener("click", exportCsv);
    els.copySummaryBtn.addEventListener("click", copySummary);

    els.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const isDark = current === "dark" || (!current && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const next = isDark ? "light" : "dark";
      localStorage.setItem("driveguard.theme", next);
      applyTheme(next);
    });

    els.segmentedBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        encryptMode = btn.dataset.mode;
        els.segmentedBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        els.passphraseField.hidden = encryptMode !== "passphrase";
        els.keyRevealCallout.hidden = true;
      });
    });

    els.encryptBtn.addEventListener("click", handleEncrypt);
    els.decryptBtn.addEventListener("click", handleDecrypt);
    els.copyKeyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(els.revealedKey.textContent).then(
        () => showToast({ type: "success", message: "Key copied to clipboard." }),
        () => showToast({ type: "error", message: "Couldn't copy — copy it manually instead." })
      );
    });

    els.clearHistoryBtn.addEventListener("click", async () => {
      await fetch("/api/history", { method: "DELETE" });
      loadHistory();
      showToast({ type: "info", message: "History cleared." });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "/") return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const scanPanel = document.querySelector('.tab-panel[data-tab-panel="scan"]');
      if (!scanPanel.classList.contains("is-active") || els.toolbar.hidden) return;
      e.preventDefault();
      els.searchInput.focus();
    });
  }

  /* ============ Google Picker ============ */
  window.onGapiLoad = function onGapiLoad() {
    gapi.load("picker", () => pickerResolve());
  };

  async function openPicker() {
    els.pickFolderBtn.disabled = true;
    try {
      await pickerReady;
      const tokenRes = await fetch("/api/picker-token");
      if (tokenRes.status === 401) {
        els.reauthBanner.hidden = false;
        return;
      }
      if (!tokenRes.ok) {
        showToast({ type: "error", message: "Couldn't prepare the folder picker. Please try again." });
        return;
      }
      const { accessToken, apiKey, appId } = await tokenRes.json();

      const view = new google.picker.DocsView(google.picker.ViewId.FOLDERS)
        .setSelectFolderEnabled(true)
        .setIncludeFolders(true);

      const builder = new google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(accessToken)
        .setDeveloperKey(apiKey)
        .setCallback(onPickerResult);

      if (appId) builder.setAppId(appId);

      builder.build().setVisible(true);
    } finally {
      els.pickFolderBtn.disabled = false;
    }
  }

  function onPickerResult(data) {
    if (data.action === google.picker.Action.PICKED) {
      const doc = data.docs[0];
      runScan(doc.id, doc.name);
    }
  }

  /* ============ Scanning ============ */
  async function runScan(folderId, folderName) {
    lastFolderId = folderId;
    els.reauthBanner.hidden = true;
    clearResults();
    els.loadingText.textContent = `Scanning "${folderName}"…`;
    els.loadingState.hidden = false;

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId }),
      });

      if (res.status === 401) {
        els.loadingState.hidden = true;
        els.reauthBanner.hidden = false;
        return;
      }
      if (!res.ok) {
        els.loadingState.hidden = true;
        showToast({ type: "error", message: "Something went wrong scanning that folder. Please try again." });
        return;
      }

      const data = await res.json();
      currentFiles = data.files;
      currentFolder = data.folder;
      els.loadingState.hidden = true;
      els.folderLabel.textContent = `Scanned "${data.folder.name}" · ${data.files.length} file${data.files.length === 1 ? "" : "s"}`;
      els.rescanBtn.hidden = false;
      els.truncatedBanner.hidden = !data.truncated;
      render();
    } catch (err) {
      els.loadingState.hidden = true;
      showToast({ type: "error", message: "Network error while scanning. Please check the server is running and try again." });
    }
  }

  /* ============ Rendering ============ */
  function renderCard(file, index) {
    const sharingSub =
      file.sharing === "restricted" && file.external > 0
        ? `${SHARING_LABEL[file.sharing]} · ${file.external} external`
        : SHARING_LABEL[file.sharing] || "Unknown";

    const nameHtml = file.webViewLink
      ? `<a href="${escapeHtml(file.webViewLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(file.name)}</a>`
      : escapeHtml(file.name);

    const delay = Math.min(index * 30, 300);

    return `
      <article class="file-card" data-risk="${file.level}" data-id="${file.id}" style="animation-delay:${delay}ms">
        <div class="file-card-top">
          <div class="file-meta">
            <span class="file-type-badge">${escapeHtml(file.type.slice(0, 6).toUpperCase())}</span>
            <div class="file-name-wrap">
              <div class="file-name" title="${escapeHtml(file.name)}">${nameHtml}</div>
              <div class="file-sub">${escapeHtml(sharingSub)}</div>
            </div>
          </div>
          <div class="file-card-top-row">
            <span class="risk-badge" data-risk="${file.level}">${RISK_ICON[file.level]}${RISK_LABEL[file.level]}</span>
          </div>
        </div>
        <div class="file-card-body">
          <ul class="reason-list">
            ${file.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
          </ul>
          ${
            file.actions.length
              ? `<div class="action-chips">${file.actions.map((a) => `<span class="action-chip">${ACTION_ICON}${escapeHtml(a)}</span>`).join("")}</div>`
              : ""
          }
        </div>
      </article>
    `;
  }

  function render() {
    els.statsRow.hidden = currentFiles.length === 0;
    els.toolbar.hidden = currentFiles.length === 0;

    els.statTotal.textContent = String(currentFiles.length);
    els.statSensitive.textContent = String(currentFiles.filter((f) => f.flaggedByName).length);
    els.statPublic.textContent = String(currentFiles.filter((f) => f.sharing === "anyone").length);

    if (currentFiles.length === 0) {
      els.statRiskLabel.textContent = "—";
      els.statRisk.style.color = "var(--text-muted)";
    } else {
      const order = { low: 0, medium: 1, high: 2 };
      const worst = currentFiles.reduce((acc, f) => (order[f.level] > order[acc] ? f.level : acc), "low");
      els.statRiskLabel.textContent = RISK_LABEL[worst];
      els.statRisk.style.color = worst === "high" ? "var(--critical)" : worst === "medium" ? "var(--warning)" : "var(--good)";
    }

    const order = { high: 0, medium: 1, low: 2 };
    const visible = currentFiles
      .filter((f) => activeFilter === "all" || f.level === activeFilter)
      .filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => order[a.level] - order[b.level]);

    if (currentFiles.length === 0) {
      els.emptyTitle.textContent = currentFolder ? "No files found" : "No folder scanned yet";
      els.emptyBody.textContent = currentFolder
        ? `"${currentFolder.name}" doesn't have any files DriveGuard could check.`
        : 'Click "Choose folder" above and pick a folder from your Drive.';
      els.emptyState.classList.add("is-visible");
      els.fileList.innerHTML = "";
      return;
    }

    if (visible.length === 0) {
      els.emptyState.classList.remove("is-visible");
      els.fileList.innerHTML = `<div class="card" style="text-align:center;color:var(--text-secondary);font-size:0.88rem;">No files match your search or filter.</div>`;
      return;
    }

    els.emptyState.classList.remove("is-visible");
    els.fileList.innerHTML = visible.map(renderCard).join("");
  }

  /* ============ CSV export / copy summary ============ */
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csvEscape(value) {
    const s = String(value ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportCsv() {
    if (currentFiles.length === 0) return;
    const header = ["Name", "Type", "Risk", "Sharing", "External shares", "Reasons"];
    const rows = currentFiles.map((f) => [f.name, f.type, RISK_LABEL[f.level], SHARING_LABEL[f.sharing] || f.sharing, f.external, f.reasons.join(" | ")]);
    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const safeFolderName = (currentFolder && currentFolder.name ? currentFolder.name : "scan").replace(/[^a-z0-9]+/gi, "_").toLowerCase();
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `driveguard-${safeFolderName}.csv`);
    showToast({ type: "success", message: "CSV exported." });
  }

  function copySummary() {
    if (currentFiles.length === 0) return;
    const counts = { high: 0, medium: 0, low: 0 };
    currentFiles.forEach((f) => counts[f.level]++);
    const lines = [
      `DriveGuard summary — "${currentFolder ? currentFolder.name : "folder"}"`,
      `${currentFiles.length} files scanned · High: ${counts.high} · Medium: ${counts.medium} · Low: ${counts.low}`,
      "",
      ...currentFiles
        .filter((f) => f.level !== "low")
        .map((f) => `- [${RISK_LABEL[f.level]}] ${f.name}`),
    ];
    navigator.clipboard.writeText(lines.join("\n")).then(
      () => showToast({ type: "success", message: "Summary copied to clipboard." }),
      () => showToast({ type: "error", message: "Couldn't copy — clipboard access denied." })
    );
  }

  /* ============ Encrypt / Decrypt ============ */
  function logHistory(entry) {
    fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    }).catch(() => {});
  }

  async function handleEncrypt() {
    const file = els.encryptFileInput.files[0];
    if (!file) {
      showToast({ type: "error", message: "Choose a file to encrypt first." });
      return;
    }
    if (encryptMode === "passphrase" && !els.encryptPassphrase.value) {
      showToast({ type: "error", message: "Enter a passphrase." });
      return;
    }

    els.encryptBtn.disabled = true;
    els.keyRevealCallout.hidden = true;
    try {
      const result = await window.DriveGuardCrypto.encryptFile(file, {
        mode: encryptMode,
        passphrase: els.encryptPassphrase.value,
      });
      downloadBlob(result.blob, result.downloadName);

      if (result.keyBase64) {
        els.revealedKey.textContent = result.keyBase64;
        els.keyRevealCallout.hidden = false;
      }

      logHistory({ type: "encrypt", fileName: file.name, mode: encryptMode, size: file.size });
      showToast({ type: "success", message: `Encrypted "${file.name}" — check your downloads.` });
      els.encryptFileInput.value = "";
      els.encryptPassphrase.value = "";
    } catch (err) {
      showToast({ type: "error", message: err.message || "Encryption failed." });
    } finally {
      els.encryptBtn.disabled = false;
    }
  }

  async function handleDecrypt() {
    const file = els.decryptFileInput.files[0];
    if (!file) {
      showToast({ type: "error", message: "Choose an encrypted file first." });
      return;
    }
    const secret = els.decryptSecret.value;
    if (!secret) {
      showToast({ type: "error", message: "Enter the passphrase or key." });
      return;
    }

    els.decryptBtn.disabled = true;
    try {
      const result = await window.DriveGuardCrypto.decryptFile(file, { passphrase: secret, keyBase64: secret });
      downloadBlob(result.blob, result.downloadName);
      logHistory({ type: "decrypt", fileName: result.downloadName, size: result.blob.size });
      showToast({ type: "success", message: `Decrypted — downloading "${result.downloadName}".` });
      els.decryptFileInput.value = "";
      els.decryptSecret.value = "";
    } catch (err) {
      showToast({ type: "error", message: err.message || "Decryption failed." });
    } finally {
      els.decryptBtn.disabled = false;
    }
  }

  /* ============ History ============ */
  function relativeTime(iso) {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffSec = Math.round(diffMs / 1000);
    if (diffSec < 60) return "just now";
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
    const diffDay = Math.round(diffHr / 24);
    if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
    return new Date(iso).toLocaleDateString();
  }

  function historyTitle(entry) {
    if (entry.type === "scan") {
      const count = entry.size || 0;
      return `Scanned "${entry.fileName}" — ${count} file${count === 1 ? "" : "s"}, worst risk: ${RISK_LABEL[entry.mode] || entry.mode}`;
    }
    if (entry.type === "encrypt") {
      return `Encrypted "${entry.fileName}" (${entry.mode === "key" ? "random key" : "passphrase"})`;
    }
    return `Decrypted "${entry.fileName}"`;
  }

  function renderHistoryItem(entry, index) {
    const delay = Math.min(index * 25, 200);
    return `
      <div class="history-item" style="animation-delay:${delay}ms">
        <span class="history-icon history-icon--${entry.type}">${HISTORY_ICON[entry.type] || HISTORY_ICON.scan}</span>
        <div class="history-body">
          <div class="history-title">${escapeHtml(historyTitle(entry))}</div>
          <div class="history-time">${relativeTime(entry.timestamp)}</div>
        </div>
      </div>
    `;
  }

  async function loadHistory() {
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      const entries = data.entries || [];
      if (entries.length === 0) {
        els.historyEmpty.hidden = false;
        els.historyList.innerHTML = "";
        return;
      }
      els.historyEmpty.hidden = true;
      els.historyList.innerHTML = entries.map(renderHistoryItem).join("");
    } catch {
      els.historyEmpty.hidden = false;
      els.historyList.innerHTML = "";
    }
  }

  /* ============ Theme ============ */
  function applyTheme(theme) {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
    else document.documentElement.removeAttribute("data-theme");
    const isDark = theme === "dark" || (!theme && window.matchMedia("(prefers-color-scheme: dark)").matches);
    els.iconSun.style.display = isDark ? "none" : "block";
    els.iconMoon.style.display = isDark ? "block" : "none";
  }

  init();
})();
