function renderLayout(pageTitle, activeId, onPinConnected) {
  const isSubPage = window.location.pathname.includes("/pages/");
  const base = isSubPage ? "../../" : "./";
  const isReportOpen = ["ticket", "cpaas", "cloudx"].includes(activeId);
  const activeUser = (typeof getSavedUser === "function" && getSavedUser()) ? getSavedUser() : "";

  // 1. Inject CSS khusus Smart Sidebar (otomatis jalan tanpa edit style.css)
  if (!document.getElementById("smart-sidebar-style")) {
    const style = document.createElement("style");
    style.id = "smart-sidebar-style";
    style.textContent = `
      /* Edge Sensor & Visual Handle di pinggir kiri */
      .sb-edge-sensor {
        position: fixed;
        top: 0;
        left: 0;
        width: 14px;
        height: 100vh;
        z-index: 998;
      }
      .sb-edge-pill {
        position: fixed;
        top: 50%;
        left: 4px;
        transform: translateY(-50%);
        width: 4px;
        height: 52px;
        border-radius: 99px;
        background: rgba(15, 23, 42, 0.25);
        z-index: 999;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .sb-edge-sensor:hover + .sb-edge-pill,
      .sb-edge-pill:hover {
        width: 6px;
        height: 76px;
        background: #0f172a;
      }
      body.sb-pinned .sb-edge-sensor,
      body.sb-pinned .sb-edge-pill,
      body.sb-open .sb-edge-pill {
        opacity: 0;
        pointer-events: none;
      }

      /* Smart Sidebar Base */
      .sidebar {
        position: fixed !important;
        top: 0;
        left: 0;
        width: 250px;
        height: 100vh;
        z-index: 1001;
        transform: translateX(-105%);
        transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease !important;
        box-shadow: none;
      }
      .sidebar.is-open,
      body.sb-pinned .sidebar {
        transform: translateX(0) !important;
      }
      .sidebar.is-open {
        box-shadow: 12px 0 32px rgba(0, 0, 0, 0.14);
      }

      /* Header Sidebar + Tombol Pin */
      .sb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 16px;
      }
      .sb-header .brand {
        margin-bottom: 0 !important;
      }
      .sb-pin-btn {
        background: transparent;
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: inherit;
        width: 28px;
        height: 28px;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        opacity: 0.65;
        transition: all 0.18s ease;
      }
      .sb-pin-btn:hover {
        opacity: 1;
        background: rgba(148, 163, 184, 0.15);
      }
      .sb-pin-btn.active {
        opacity: 1;
        background: #0f172a;
        color: #ffffff;
        border-color: #0f172a;
      }

      /* Main Content otomatis melar saat sidebar hide */
      .main {
        margin-left: 0 !important;
        width: 100% !important;
        transition: margin-left 0.26s cubic-bezier(0.22, 1, 0.36, 1), width 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @media (min-width: 769px) {
        body.sb-pinned .main {
          margin-left: 250px !important;
          width: calc(100% - 250px) !important;
        }
      }

      /* Backdrop khusus Mobile / Layar Kecil */
      .sb-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.35);
        backdrop-filter: blur(2px);
        z-index: 1000;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }
      @media (max-width: 768px) {
        .sb-edge-sensor, .sb-edge-pill, .sb-pin-btn { display: none !important; }
        body.sb-open .sb-backdrop {
          opacity: 1;
          pointer-events: auto;
        }
      }

      /* Footer hint shortcut */
      .sb-hint {
        margin-top: auto;
        padding-top: 16px;
        font-size: 11px;
        opacity: 0.55;
        display: flex;
        justify-content: space-between;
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
        <div class="brand">NOC DASHBOARD</div>
        <button class="sb-pin-btn" id="sbPinBtn" title="Kunci / Auto-hide Sidebar (Ctrl+B / Cmd+B)">📌</button>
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
        <span>⌘/Ctrl + B</span>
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
  document.querySelector(".main").insertAdjacentHTML("afterbegin", topbarHTML);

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
  const toggleBtn = document.getElementById("sbToggleBtn");
  const modeText = document.getElementById("sbModeText");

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
      modeText.textContent = "Mode: Auto-Hide";
    }
  }

  function togglePin() {
    isPinned = !isPinned;
    localStorage.setItem(PIN_KEY, String(isPinned));
    applyPinState();
    if (!isPinned) closeSidebar(120);
  }

  // Terapkan state awal saat halaman dibuka
  applyPinState();

  // A. Edge-Hover Detection (Desktop)
  edgeSensor.addEventListener("mouseenter", () => {
    if (!isMobile() && !isPinned) openSidebar();
  });
  edgePill.addEventListener("mouseenter", () => {
    if (!isMobile() && !isPinned) openSidebar();
  });
  edgePill.addEventListener("click", openSidebar);

  // Jaga tetap kebuka selama kursor di dalam sidebar, tutup halus pas keluar
  sidebar.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  sidebar.addEventListener("mouseleave", () => {
    if (!isMobile() && !isPinned) closeSidebar(260);
  });

  // B. Focus-Aware: otomatis sembunyi begitu user mulai ngetik di form/input
  document.addEventListener("focusin", (e) => {
    if (!isPinned && e.target.matches("input, textarea, select")) {
      closeSidebar(0);
    }
  });

  // C. Tombol Pin & Tombol ☰ di Topbar
  pinBtn.addEventListener("click", togglePin);
  toggleBtn.addEventListener("click", () => {
    if (isMobile()) {
      sidebar.classList.contains("is-open") ? closeSidebar(0) : openSidebar();
    } else {
      togglePin();
    }
  });

  // D. Klik area luar (Backdrop) untuk tutup di mobile
  backdrop.addEventListener("click", () => closeSidebar(0));

  // E. Keyboard Shortcut: Ctrl+B (Win) atau Cmd+B (Mac) + Esc untuk tutup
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

  // F. Responsif saat ukuran jendela diubah
  window.addEventListener("resize", applyPinState);
}

function toggleGroup(btn) {
  btn.classList.toggle("open");
  btn.nextElementSibling.classList.toggle("show");
}
