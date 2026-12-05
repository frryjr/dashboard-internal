function renderLayout(pageTitle, activeId, onPinConnected) {
  const isSubPage = window.location.pathname.includes("/pages/");
  const base = isSubPage ? "../../" : "./";

  // Otomatis buka grup kalau user sedang di salah satu sub-menu 1, 2, atau 3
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

  const topbarHTML = `
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn-outline" onclick="document.getElementById('sidebar').classList.toggle('collapsed')">☰</button>
        <strong>${pageTitle}</strong>
      </div>
      <div class="pin-box">
        <input type="password" id="pinInput" placeholder="PIN Akses" value="${getSavedPin()}" />
        <button class="btn-outline" id="btnConnectPin">Connect</button>
      </div>
    </header>
  `;

  document.body.insertAdjacentHTML("afterbegin", sidebarHTML);
  document.querySelector(".main").insertAdjacentHTML("afterbegin", topbarHTML);

  document.getElementById("btnConnectPin").addEventListener("click", () => {
    savePin(document.getElementById("pinInput").value);
    if (typeof onPinConnected === "function") onPinConnected();
    else showAlert("PIN disimpan!", false);
  });
}

function toggleGroup(btn) {
  btn.classList.toggle("open");
  btn.nextElementSibling.classList.toggle("show");
}
