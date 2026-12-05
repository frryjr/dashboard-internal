function renderLayout(pageTitle, activeId, onPinConnected) {
  const isSubPage = window.location.pathname.includes("/pages/");
  const base = isSubPage ? "../../" : "./";

  // Otomatis buka grup Report Surveillance kalau sedang di salah satu sub-menu
  const isReportOpen = ["ticket", "cpaas", "cloudx"].includes(activeId);

  const sidebarHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="brand">NOC DASHBOARD</div>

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
    </aside>
  `;

const activeUser = (typeof getSavedUser === "function" && getSavedUser()) ? getSavedUser() : "";

  const topbarHTML = `
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn-outline" onclick="document.getElementById('sidebar').classList.toggle('collapsed')">☰</button>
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

  // Jalankan callback data awal (misal load PIC / data ticket) jika PIN sudah tersimpan
  if (typeof onPinConnected === "function" && typeof getSavedPin === "function" && getSavedPin()) {
    onPinConnected();
  }
}

function toggleGroup(btn) {
  btn.classList.toggle("open");
  btn.nextElementSibling.classList.toggle("show");
}
