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
        transition: transform 0.18s ease, background 0.18s ease, opacity 0.18s ease;
      }
      .sb-edge-sensor:hover + .sb-edge-pill,
      .sb-edge-pill:hover {
        transform: translateY(-50%) scaleX(1.5) scaleY(1.35);
        background: #0f172a;
      }
      body.sb-pinned .sb-edge-sensor,
      body.sb-pinned .sb-edge-pill,
      body.sb-open .sb-edge-pill {
        opacity: 0;
        pointer-events: none;
      }

      /* Smart Sidebar Base (Full GPU transform) */
      .sidebar {
        position: fixed !important;
        top: 0;
        left: 0;
        width: 250px;
        height: 100vh;
        z-index: 1001;
        transform: translate3d(-100%, 0, 0);
        will-change: transform;
        transition: transform 0.22s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
        box-shadow: none;
      }
      .sidebar.is-open,
      body.sb-pinned .sidebar {
        transform: translate3d(0, 0, 0) !important;
      }
      .sidebar.is-open {
        box-shadow: 10px 0 28px rgba(0, 0, 0, 0.12);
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
        transition: opacity 0.15s ease, background 0.15s ease;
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

      /* Main Content tanpa animasi reflow biar gak patah-patah */
      .main {
        margin-left: 0 !important;
        width: 100% !important;
      }
      @media (min-width: 769px) {
        body.sb-pinned .main {
          margin-left: 250px !important;
          width: calc(100% - 250px) !important;
        }
      }

      /* Backdrop khusus Mobile / Layar Kecil (tanpa blur berat) */
      .sb-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.4);
        z-index: 1000;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease;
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
        <div class="brand">INTERNAL B2B</div>
        <button class="sb-pin-btn" id="sbPinBtn" title="Kunci / Auto-hide Sidebar (Ctrl+B / Cmd+B)">🔵</button>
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
    if (!isPinned) closeSidebar(0);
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
    if (!isMobile() && !isPinned) closeSidebar(220);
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

/* =========================================================
   COSMIC 3D BACKGROUND FOR #pin-gate (AUTO-INJECT)
   ========================================================= */
(() => {
  function initPinCosmic(gate) {
    if (!gate || gate.querySelector('#pin-cosmic-bg')) return;

    // Otomatis bikin & selipin <canvas> di belakang form login
    const canvas = document.createElement('canvas');
    canvas.id = 'pin-cosmic-bg';
    gate.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let w, h, cx, cy;
    const STAR_COUNT = 550;
    const MAX_DEPTH = 1200;

    let speed = 38;           // Tarikan awal kencang
    const TARGET_SPEED = 1.4; // Kecepatan pelan setelah ngerem
    const DECEL_RATE = 0.025; // Kehalusan rem

    const stars = [];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      cx = w > 768 ? w * 0.38 : w * 0.5;
      cy = h * 0.5;
    }

    function createStar(randomZ = true) {
      return {
        x: (Math.random() - 0.5) * w * 2.2,
        y: (Math.random() - 0.5) * h * 2.2,
        z: randomZ ? Math.random() * MAX_DEPTH : MAX_DEPTH,
        pz: MAX_DEPTH,
        size: Math.random() * 1.6 + 0.6
      };
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push(createStar(true));
    }

    function animate() {
      if (!document.body.contains(gate) || gate.classList.contains('unlocked')) {
        window.removeEventListener('resize', resize);
        return;
      }

      ctx.clearRect(0, 0, w, h);
      speed += (TARGET_SPEED - speed) * DECEL_RATE;

      const fov = Math.min(w, h) * 0.85;

      for (let i = 0; i < STAR_COUNT; i++) {
        const s = stars[i];
        s.pz = s.z;
        s.z -= speed;

        if (s.z <= 1) {
          s.x = (Math.random() - 0.5) * w * 2.2;
          s.y = (Math.random() - 0.5) * h * 2.2;
          s.z = MAX_DEPTH;
          s.pz = MAX_DEPTH;
          continue;
        }

        const sx = (s.x / s.z) * fov + cx;
        const sy = (s.y / s.z) * fov + cy;

        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

        const depthRatio = 1 - s.z / MAX_DEPTH;
        const alpha = Math.min(1, depthRatio * 1.25);
        const radius = Math.max(0.7, depthRatio * s.size * 2.6);

        if (speed > 4) {
          const px = (s.x / s.pz) * fov + cx;
          const py = (s.y / s.pz) * fov + cy;
          ctx.strokeStyle = `rgba(0, 0, 0, ${alpha * 0.85})`;
          ctx.lineWidth = radius;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.9})`;
          ctx.fillRect(sx - radius / 2, sy - radius / 2, radius, radius);
        }
      }

      requestAnimationFrame(animate);
    }

    animate();
  }

  // Cek langsung kalau #pin-gate sudah keburu dirender
  const existingGate = document.getElementById('pin-gate');
  if (existingGate) {
    initPinCosmic(existingGate);
    return;
  }

  // Kalau #pin-gate baru muncul belakangan lewat renderLayout(), pantau otomatis
  const observer = new MutationObserver(() => {
    const gate = document.getElementById('pin-gate');
    if (gate) {
      observer.disconnect();
      initPinCosmic(gate);
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
