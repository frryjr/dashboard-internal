function renderLayout(pageTitle, activeId, onPinConnected) {
  const isSubPage = window.location.pathname.includes("/pages/");
  const base = isSubPage ? "../../" : "./";
  const isReportOpen = ["ticket", "cpaas", "cloudx"].includes(activeId);
  const activeUser = (typeof getSavedUser === "function" && getSavedUser()) ? getSavedUser() : "";

  // 1. Inject CSS khusus Smart Sidebar (anti bentrok style.css & responsif HP/Laptop)
  if (!document.getElementById("smart-sidebar-style")) {
    const style = document.createElement("style");
    style.id = "smart-sidebar-style";
    style.textContent = `
      /* Edge Sensor & Visual Handle di pinggir kiri (z-index tinggi biar gak ketutup) */
      .sb-edge-sensor {
        position: fixed;
        top: 0;
        left: 0;
        width: 18px;
        height: 100vh;
        height: 100dvh;
        z-index: 9995;
      }
      .sb-edge-pill {
        position: fixed;
        top: 50%;
        left: 4px;
        transform: translateY(-50%);
        width: 5px;
        height: 56px;
        border-radius: 99px;
        background: rgba(15, 23, 42, 0.28);
        z-index: 9996;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .sb-edge-sensor:hover + .sb-edge-pill,
      .sb-edge-pill:hover {
        width: 7px;
        height: 80px;
        background: #0f172a;
      }
      body.sb-pinned .sb-edge-sensor,
      body.sb-pinned .sb-edge-pill,
      body.sb-open .sb-edge-pill {
        opacity: 0;
        pointer-events: none;
      }

      /* Smart Sidebar Base — Fit di Laptop & HP */
      .sidebar {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        box-sizing: border-box !important;
        width: 248px !important;
        max-width: 82vw !important;
        height: 100vh !important;
        height: 100dvh !important;
        padding: 16px 14px !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        visibility: visible !important;
        z-index: 9999 !important;
        transform: translateX(-105%) !important;
        transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease !important;
        box-shadow: none;
      }
      .sidebar.is-open,
      body.sb-pinned .sidebar {
        transform: translateX(0) !important;
      }
      .sidebar.is-open {
        box-shadow: 12px 0 32px rgba(0, 0, 0, 0.16);
      }

      /* Tipografi & Item Sidebar biar selalu fit */
      .sidebar .brand {
        font-size: clamp(14px, 1.3vw, 16px) !important;
        font-weight: 700;
        letter-spacing: 0.02em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-bottom: 0 !important;
      }
      .sidebar .menu-label {
        font-size: 11px !important;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin: 12px 0 6px !important;
        opacity: 0.6;
      }
      .sidebar .nav-link,
      .sidebar .group-toggle {
        width: 100%;
        box-sizing: border-box;
        font-size: clamp(13px, 1.1vw, 14px) !important;
        line-height: 1.35 !important;
        padding: 9px 10px !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      /* Header Sidebar + Tombol Pin (Desktop) & Close (HP) */
      .sb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
      }
      .sb-pin-btn,
      .sb-close-btn {
        flex-shrink: 0;
        background: transparent;
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: inherit;
        width: 30px;
        height: 30px;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        opacity: 0.7;
        transition: all 0.18s ease;
      }
      .sb-pin-btn:hover,
      .sb-close-btn:hover {
        opacity: 1;
        background: rgba(148, 163, 184, 0.15);
      }
      .sb-pin-btn.active {
        opacity: 1;
        background: #0f172a;
        color: #ffffff;
        border-color: #0f172a;
      }
      .sb-close-btn {
        display: none;
      }

      /* Main Content otomatis melar saat sidebar hide */
      .main {
        margin-left: 0 !important;
        width: 100% !important;
        transition: margin-left 0.25s cubic-bezier(0.22, 1, 0.36, 1), width 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @media (min-width: 769px) {
        body.sb-pinned .main {
          margin-left: 248px !important;
          width: calc(100% - 248px) !important;
        }
      }

      /* Backdrop khusus Mobile / Layar Kecil */
      .sb-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.4);
        backdrop-filter: blur(2px);
        z-index: 9998;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }

      /* Penyesuaian khusus HP (<= 768px) */
      @media (max-width: 768px) {
        .sb-edge-sensor, .sb-edge-pill, .sb-pin-btn {
          display: none !important;
        }
        .sb-close-btn {
          display: inline-flex !important;
        }
        .sidebar {
          width: min(260px, 82vw) !important;
          padding: 14px 12px !important;
        }
        .sidebar .nav-link,
        .sidebar .group-toggle {
          font-size: 14px !important;
          padding: 11px 10px !important; /* Lebih nyaman disentuh jempol */
        }
        body.sb-open .sb-backdrop {
          opacity: 1;
          pointer-events: auto;
        }
        .sb-hint .sb-shortcut {
          display: none; /* Sembunyikan shortcut keyboard di HP */
        }
      }

      /* Footer hint shortcut */
      .sb-hint {
        margin-top: auto;
        padding-top: 14px;
        font-size: 11px;
        opacity: 0.6;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        border-top: 1px solid rgba(148, 163, 184, 0.2);
      }
    `;
    document.head.appendChild(style);
  }

  // 2. Markup Sidebar + Sensor Tepi + Backdrop
  const sidebarHTML = `
    <div class="sb-edge-sensor" id="sbEdgeSensor" title="Arahkan kursor untuk buka menu"></div>
    <div class="sb-edge-pill" id="sbEdgePill" title="Klik atau arahkan kursor untuk buka menu"></div>
    <div class="sb-backdrop" id="sbBackdrop"></div>

    <aside class="sidebar" id="sidebar">
      <div class="sb-header">
        <div class="brand">INTERNAL B2B</div>
        <button class="sb-pin-btn" id="sbPinBtn" title="Kunci / Auto-hide Sidebar (Ctrl+B / Cmd+B)">📌</button>
        <button class="sb-close-btn" id="sbCloseBtn" title="Tutup Menu">✕</button>
      </div>

      <div>
        <div class="menu-label">Utama</div>
        <div class="nav-list">
          <a href="${base}index.html" class="nav-link ${activeId === 'home' ? 'active' : ''}">Beranda</a>
        </div>
      </div>

      <!-- GRUP: REPORT SURVEILLANCE -->
      <div class="menu-group">
        <button class="group-toggle ${isReportOpen ? 'open' : ''}" onclick="toggleGroup(this)">
          <span>Report Surveillance</span>
          <span class="arrow">▾</span>
        </button>
        <div class="nav-list group-items ${isReportOpen ? 'show' : ''}">
          <a href="${base}pages/log-input/ticket.html" class="nav-link ${activeId === 'ticket' ? 'active' : ''}">1. Ticket CTS/IPDM</a>
          <a href="${base}pages/log-input/cpaas.html" class="nav-link ${activeId === 'cpaas' ? 'active' : ''}">2. Laporan CPaaS</a>
          <a href="${base}pages/log-input/cloudx.html" class="nav-link ${activeId === 'cloudx' ? 'active' : ''}">3. CloudX Grafana</a>
        </div>
      </div>

      <div class="sb-hint">
        <span id="sbModeText">Mode: Auto-Hide</span>
        <span class="sb-shortcut">⌘/Ctrl + B</span>
      </div>
    </aside>
  `;

  const topbarHTML = `
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn-outline" id="sbToggleBtn" title="Buka/Tutup Sidebar">☰</button>
        <strong>${pageTitle}</strong>
      </div>
      <div class="topbar-right">
        ${activeUser ? `<span class="topbar-user">${activeUser}</span>` : ""}
        <button class="btn-outline" id="btnLockDashboard" onclick="logoutPin()">Ganti Operator / Kunci</button>
      </div>
    </header>
  `;

  document.body.insertAdjacentHTML("afterbegin", sidebarHTML);
  const mainEl = document.querySelector(".main");
  if (mainEl) mainEl.insertAdjacentHTML("afterbegin", topbarHTML);

  // 3. Jalankan Otak Smart Sidebar
  initSmartSidebar();

  // Jalankan callback data awal jika PIN sudah tersimpan
  if (typeof onPinConnected === "function" && typeof getSavedPin === "function" && getSavedPin()) {
    onPinConnected();
  }
}

function initSmartSidebar() {
  const sidebar = document.getElementById("sidebar");
  const edgeSensor = document.getElementById("sbEdgeSensor");
  const edgePill = document.getElementById("sbEdgePill");
  const backdrop = document.getElementById("sbBackdrop");
  const pinBtn = document.getElementById("sbPinBtn");
  const closeBtn = document.getElementById("sbCloseBtn");
  const toggleBtn = document.getElementById("sbToggleBtn");
  const modeText = document.getElementById("sbModeText");

  if (!sidebar) return;

  const PIN_KEY = "noc_sidebar_pinned";
  let isPinned = localStorage.getItem(PIN_KEY) === "true";
  let hideTimer = null;

  const isMobile = () => window.innerWidth <= 768;

  function openSidebar() {
    clearTimeout(hideTimer);
    sidebar.classList.add("is-open");
    document.body.classList.add("sb-open");
  }

  function closeSidebar(delay = 0) {
    if (isPinned && !isMobile()) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      sidebar.classList.remove("is-open");
      document.body.classList.remove("sb-open");
    }, delay);
  }

  function applyPinState() {
    if (isPinned && !isMobile()) {
      document.body.classList.add("sb-pinned");
      pinBtn.classList.add("active");
      modeText.textContent = "Mode: Terkunci";
    } else {
      document.body.classList.remove("sb-pinned");
      pinBtn.classList.remove("active");
      modeText.textContent = isMobile() ? "Mode: Mobile" : "Mode: Auto-Hide";
    }
  }

  function togglePin() {
    isPinned = !isPinned;
    localStorage.setItem(PIN_KEY, String(isPinned));
    applyPinState();
    if (!isPinned) closeSidebar(100);
  }

  applyPinState();

  // A. Edge-Hover & Click (Desktop)
  edgeSensor.addEventListener("mouseenter", () => {
    if (!isMobile() && !isPinned) openSidebar();
  });
  edgePill.addEventListener("mouseenter", () => {
    if (!isMobile() && !isPinned) openSidebar();
  });
  edgePill.addEventListener("click", (e) => {
    e.stopPropagation();
    openSidebar();
  });

  sidebar.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  sidebar.addEventListener("mouseleave", () => {
    if (!isMobile() && !isPinned) closeSidebar(250);
  });

  // B. Focus-Aware: tutup otomatis pas mulai ngetik di input
  document.addEventListener("focusin", (e) => {
    if (!isPinned && e.target.matches("input, textarea, select")) {
      closeSidebar(0);
    }
  });

  // C. Klik di luar sidebar (Desktop & Mobile) langsung nutup kalau gak di-pin
  document.addEventListener("click", (e) => {
    if (isPinned && !isMobile()) return;
    if (!sidebar.classList.contains("is-open")) return;
    const clickedInside = sidebar.contains(e.target) || toggleBtn.contains(e.target) || edgePill.contains(e.target);
    if (!clickedInside) closeSidebar(0);
  });

  // D. Tombol Pin, Close (HP), dan Tombol ☰ di Topbar
  pinBtn.addEventListener("click", togglePin);
  closeBtn.addEventListener("click", () => closeSidebar(0));
  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isMobile()) {
      sidebar.classList.contains("is-open") ? closeSidebar(0) : openSidebar();
    } else {
      togglePin();
    }
  });

  // E. Backdrop Mobile
  backdrop.addEventListener("click", () => closeSidebar(0));

  // F. Keyboard Shortcut: Cmd+B (Mac) / Ctrl+B (Win) + Esc
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      if (isMobile()) {
        sidebar.classList.contains("is-open") ? closeSidebar(0) : openSidebar();
      } else {
        togglePin();
      }
    } else if (e.key === "Escape" && !isPinned) {
      closeSidebar(0);
    }
  });

  // G. Responsif saat resize layar
  window.addEventListener("resize", applyPinState);
}

function toggleGroup(btn) {
  btn.classList.toggle("open");
  btn.nextElementSibling.classList.toggle("show");
}

.sidebar {
  /* ...aturan lain biarkan... */
  will-change: transform;
  transition: transform 0.22s ease !important;
}
