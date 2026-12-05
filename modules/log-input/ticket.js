let openTicketsData = [];
let currentTicketMode = "new";
let ticketSearchQuery = "";

renderLayout("Log Input — Ticket CTS/IPDM", "ticket", loadTicketInitialData);

window.addEventListener("DOMContentLoaded", () => {
  autoDetectShift();
  if (getSavedPin()) loadTicketInitialData();
  else showAlert("Masukkan PIN di pojok kanan atas lalu klik Connect.", true);

  // Update angka aging timer tiap 1 menit tanpa hit API
  setInterval(() => {
    if (openTicketsData.length > 0) renderOpenTicketsList();
  }, 60000);
});

// Ambil nama operator yang dipilih saat login PIN Gate
function getActiveOperator() {
  if (typeof getSavedOperator === "function") return getSavedOperator() || "";
  return localStorage.getItem("noc_operator") || localStorage.getItem("operatorName") || "";
}

function applyDefaultOperator() {
  const op = getActiveOperator();
  if (!op) return;
  ["t_l1open", "u_l1closed"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const hasOption = [...sel.options].some(o => o.value === op);
    if (hasOption) sel.value = op;
  });
}

function autoDetectShift() {
  const shiftEl = document.getElementById("t_shift");
  if (!shiftEl) return;
  const now = new Date();
  const totalMin = now.getHours() * 60 + now.getMinutes();
  // Pagi: 06:30 (390) s/d 18:30 (1110)
  shiftEl.value = (totalMin >= 390 && totalMin < 1110) ? "Pagi" : "Malam";
}

function clearPaste() {
  const el = document.getElementById("quickPaste");
  if (el) el.value = "";
}

function setTicketMode(mode) {
  currentTicketMode = mode;
  document.getElementById("btnModeNew").classList.toggle("active", mode === "new");
  document.getElementById("btnModeUpdate").classList.toggle("active", mode === "update");
  document.getElementById("formNewTicket").style.display = mode === "new" ? "block" : "none";
  document.getElementById("formUpdateTicket").style.display = mode === "update" ? "block" : "none";
  hideAlert();
}

async function loadTicketInitialData(silent = false) {
  try {
    if (!silent) showAlert("Memuat data tim & tiket Open...", false);
    const res = await callApi("getInitialData");

    document.querySelectorAll(".member-select").forEach(sel => {
      sel.innerHTML = res.members.map(m => `<option value="${m}">${m}</option>`).join("");
    });
    document.querySelectorAll(".member-select-opt").forEach(sel => {
      sel.innerHTML = `<option value="">-- Kosong / Tidak Ada --</option>` +
        res.members.map(m => `<option value="${m}">${m}</option>`).join("");
    });

    applyDefaultOperator();

    openTicketsData = res.openTickets || [];
    const uSelect = document.getElementById("u_select");
    uSelect.innerHTML = openTicketsData.length === 0
      ? `<option value="">Tidak ada tiket Open ditemukan</option>`
      : `<option value="">-- Pilih Ticket Number --</option>` +
        openTicketsData.map((t, idx) => `<option value="${idx}">${t.ticketNumber} | ${t.serviceImpact || t.ne || '-'} (${t.status})</option>`).join("");

    renderOpenTicketsList();
    if (!silent) showAlert("Terhubung! Siap input atau update tiket.", false);
  } catch (err) {
    showAlert(err.message, true);
  }
}

// --- Live Search & Aging Timer ---
function filterOpenTickets(val) {
  ticketSearchQuery = (val || "").trim().toLowerCase();
  renderOpenTicketsList();
}

function getAgingInfo(startTimeStr) {
  if (!startTimeStr) return null;
  const start = new Date(startTimeStr);
  if (isNaN(start.getTime())) return null;

  const diffMin = Math.max(0, Math.floor((Date.now() - start.getTime()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  const text = hrs > 0 ? `${hrs}j ${mins}m` : `${mins}m`;

  // Threshold warna: >= 4 jam merah, >= 2 jam kuning
  let level = "normal";
  if (diffMin >= 240) level = "danger";
  else if (diffMin >= 120) level = "warn";

  return { text, level };
}

function renderOpenTicketsList() {
  const listEl = document.getElementById("openTicketsList");
  const badgeEl = document.getElementById("openCountBadge");
  if (badgeEl) badgeEl.textContent = openTicketsData.length;
  if (!listEl) return;

  if (openTicketsData.length === 0) {
    listEl.innerHTML = `<div class="noc-empty">Belum ada tiket Open di Spreadsheet.</div>`;
    return;
  }

  let items = openTicketsData.map((t, idx) => ({ ...t, _idx: idx })).reverse();

  if (ticketSearchQuery) {
    items = items.filter(t =>
      (t.ticketNumber || "").toLowerCase().includes(ticketSearchQuery) ||
      (t.serviceImpact || "").toLowerCase().includes(ticketSearchQuery) ||
      (t.ne || "").toLowerCase().includes(ticketSearchQuery)
    );
  } else {
    items = items.slice(0, 10);
  }

  if (items.length === 0) {
    listEl.innerHTML = `<div class="noc-empty">Tiket "${ticketSearchQuery}" tidak ditemukan.</div>`;
    return;
  }

  listEl.innerHTML = items.map(t => {
    const aging = getAgingInfo(t.startTime);
    const agingHtml = aging
      ? `<span class="noc-aging aging-${aging.level}">${aging.text}</span>`
      : "";

    return `
      <div class="noc-live-item" onclick="quickSelectTicket(${t._idx})">
        <div class="noc-live-top">
          <span class="noc-live-id">${t.ticketNumber}</span>
          <div class="noc-live-meta">
            ${agingHtml}
            <span class="noc-live-status">${t.status || 'Open'}</span>
            <button type="button" class="noc-copy-btn" title="Copy Handover" onclick="copyTicketSummary(${t._idx}, event)">Copy</button>
          </div>
        </div>
        <div class="noc-live-sub">${t.serviceImpact || t.ne || '-'}</div>
      </div>
    `;
  }).join("");
}

function copyTicketSummary(idx, ev) {
  if (ev) ev.stopPropagation();
  const t = openTicketsData[idx];
  if (!t) return;

  const aging = getAgingInfo(t.startTime);
  const text = [
    `*Ticket:* ${t.ticketNumber}`,
    `*Status:* ${t.status || "Open"}${aging ? ` (${aging.text})` : ""}`,
    `*Impact:* ${t.serviceImpact || "-"}`,
    `*NE:* ${t.ne || "-"}`,
    `*Problem:* ${t.problem || "-"}`,
    `*Action:* ${t.action || "-"}`
  ].join("\n");

  navigator.clipboard.writeText(text)
    .then(() => showAlert(`Ringkasan ${t.ticketNumber} berhasil disalin ke clipboard!`, false))
    .catch(() => showAlert("Gagal menyalin ke clipboard.", true));
}

function quickSelectTicket(idx) {
  setTicketMode("update");
  const uSelect = document.getElementById("u_select");
  if (uSelect) {
    uSelect.value = idx;
    fillTicketDetail();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// --- Smart Quick Paste ---
function parseBroadcast(raw) {
  if (!raw || raw.trim().length < 10) return;

  const keys = "Ticket ID|Alarm|Corporate|Service Impact|KPI Impact|APN|Severity|Start Time|Clear Time|Regional|NE|Thanks & Regards";
  const extract = key => {
    const regex = new RegExp(key + "\\s*:\\s*([\\s\\S]*?)(?=\\s+(?:" + keys + ")\\s*(?::|,|$)|$)", "i");
    const m = raw.match(regex);
    return m ? m[1].replace(/\s+/g, " ").trim() : "";
  };
  const toDatetimeLocal = str => {
    if (!str || str === "-") return "";
    const m = str.match(/(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
    return m ? `${m[1]}T${m[2]}` : "";
  };

  const ticketId = extract("Ticket ID");
  const alarm = extract("Alarm");
  const corporate = extract("Corporate");
  const serviceImpact = extract("Service Impact");
  const kpiImpact = extract("KPI Impact");
  const apn = extract("APN");
  const severity = extract("Severity").toUpperCase();
  const startTime = toDatetimeLocal(extract("Start Time"));
  const clearTime = toDatetimeLocal(extract("Clear Time"));
  const regional = extract("Regional");
  const ne = extract("NE");

  const foundIdx = ticketId
    ? openTicketsData.findIndex(t => t.ticketNumber.toLowerCase() === ticketId.toLowerCase())
    : -1;

  // Smart Auto-Switch: kalau sedang di tab New tapi tiket sudah ada di Open, langsung pindah ke Update
  if (currentTicketMode === "new" && foundIdx !== -1) {
    setTicketMode("update");
    document.getElementById("u_select").value = foundIdx;
    fillTicketDetail();
    if (clearTime) {
      document.getElementById("u_endtime").value = clearTime;
      const stEl = document.getElementById("u_status");
      stEl.value = "Closed";
      syncBadge(stEl, "st-");
    }
    showAlert(`Tiket ${ticketId} sudah ada di Open — otomatis pindah ke mode Update!`, false);
    return;
  }

  if (currentTicketMode === "new") {
    if (ticketId) document.getElementById("t_number").value = ticketId;

    let fullImpact = serviceImpact;
    if (kpiImpact) fullImpact += (fullImpact ? " | KPI Impact : " : "KPI Impact : ") + kpiImpact;
    if (apn) fullImpact += (fullImpact ? " | APN : " : "APN : ") + apn;
    if (fullImpact) document.getElementById("t_impact").value = fullImpact;

    if (alarm) document.getElementById("t_type").value = "Alarm/Event";
    if (apn) document.getElementById("t_service").value = "APN";
    if (["MINOR", "MAJOR", "CRITICAL"].includes(severity)) {
      const sevEl = document.getElementById("t_severity");
      sevEl.value = severity;
      syncBadge(sevEl, "sev-");
    }
    if (startTime) document.getElementById("t_start").value = startTime;
    if (regional) document.getElementById("t_region").value = regional;
    if (ne) document.getElementById("t_ne").value = ne;

    const remarks = [];
    if (corporate) remarks.push("Corporate: " + corporate);
    if (alarm) remarks.push("Alarm: " + alarm);
    if (remarks.length > 0) document.getElementById("t_remark").value = remarks.join(" | ");

    showAlert("Broadcast terbaca! Cek data & klik Simpan.", false);
  } else if (ticketId) {
    if (foundIdx !== -1) {
      document.getElementById("u_select").value = foundIdx;
      fillTicketDetail();
      if (clearTime) {
        document.getElementById("u_endtime").value = clearTime;
        const stEl = document.getElementById("u_status");
        stEl.value = "Closed";
        syncBadge(stEl, "st-");
      }
      showAlert(`Tiket ${ticketId} ditemukan! Lengkapi Action & PIC lalu klik Update.`, false);
    } else {
      showAlert(`Tiket ${ticketId} tidak ditemukan di daftar tiket Open.`, true);
    }
  }
}

function fillTicketDetail() {
  const idx = document.getElementById("u_select").value;
  if (idx === "") return;
  const t = openTicketsData[idx];
  document.getElementById("u_impact").value = t.serviceImpact || "";
  const stEl = document.getElementById("u_status");
  stEl.value = t.status || "Open";
  syncBadge(stEl, "st-");
  document.getElementById("u_l2open").value = t.l2Open || "";
  document.getElementById("u_problem").value = t.problem || "";
  document.getElementById("u_action").value = t.action || "";
  document.getElementById("u_remark").value = t.remark || "";
  applyDefaultOperator();
}

async function handleNewTicket(e) {
  e.preventDefault();
  const ticketNumber = document.getElementById("t_number").value.trim();

  // Validasi duplikat sebelum kirim
  const isDup = openTicketsData.some(t => t.ticketNumber.toLowerCase() === ticketNumber.toLowerCase());
  if (isDup) {
    return showAlert(`Tiket ${ticketNumber} sudah ada di daftar Open! Gunakan tab Update.`, true);
  }

  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("submitNewTicket", {
      ticketNumber,
      serviceImpact: document.getElementById("t_impact").value,
      severity: document.getElementById("t_severity").value,
      ticketType: document.getElementById("t_type").value,
      serviceType: document.getElementById("t_service").value,
      startTime: document.getElementById("t_start").value,
      ne: document.getElementById("t_ne").value,
      region: document.getElementById("t_region").value,
      shift: document.getElementById("t_shift").value,
      l1Open: document.getElementById("t_l1open").value,
      assignee: document.getElementById("t_assignee").value,
      problem: document.getElementById("t_problem").value,
      remark: document.getElementById("t_remark").value
    });
    showAlert(res.message, false);
    form.reset();
    autoDetectShift();
    applyDefaultOperator();
    syncBadge(document.getElementById("t_severity"), "sev-");
    clearPaste();
    loadTicketInitialData(true);
  } catch (err) {
    showAlert(err.message, true);
  }
  setLoading(form, false);
}

async function handleUpdateTicket(e) {
  e.preventDefault();
  const idx = document.getElementById("u_select").value;
  if (idx === "") return showAlert("Pilih tiket terlebih dahulu!", true);

  const t = openTicketsData[idx];
  const status = document.getElementById("u_status").value;
  const endTime = document.getElementById("u_endtime").value;
  const ticketAction = document.getElementById("u_action").value.trim();

  // Validasi khusus saat Closing
  if (status === "Closed") {
    if (!endTime) return showAlert("End Time wajib diisi jika status Closed!", true);
    if (!ticketAction) return showAlert("Action wajib diisi sebelum menutup tiket!", true);
    if (t.startTime && new Date(endTime) < new Date(t.startTime)) {
      return showAlert("End Time tidak boleh lebih awal dari Start Time!", true);
    }
  }

  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("updateTicket", {
      rowNum: t.rowNum,
      ticketNumber: t.ticketNumber,
      serviceImpact: document.getElementById("u_impact").value,
      status,
      endTime,
      l2Open: document.getElementById("u_l2open").value,
      l2Closed: document.getElementById("u_l2closed").value,
      l1Closed: document.getElementById("u_l1closed").value,
      problem: document.getElementById("u_problem").value,
      ticketAction,
      remark: document.getElementById("u_remark").value
    });
    showAlert(res.message, false);
    form.reset();
    applyDefaultOperator();
    syncBadge(document.getElementById("u_status"), "st-");
    clearPaste();
    loadTicketInitialData(true);
  } catch (err) {
    showAlert(err.message, true);
  }
  setLoading(form, false);
}

// --- UI Helpers ---
function syncBadge(el, prefix) {
  if (!el) return;
  [...el.classList].forEach(c => {
    if (c.startsWith(prefix)) el.classList.remove(c);
  });
  if (el.value) el.classList.add(prefix + el.value);
}

function fillNow(inputId) {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const el = document.getElementById(inputId);
  if (el) el.value = now.toISOString().slice(0, 16);
}
