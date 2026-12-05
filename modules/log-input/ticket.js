let openTicketsData = [];
let currentTicketMode = "new";

renderLayout("Log Input — Ticket CTS/IPDM", "ticket", loadTicketInitialData);

window.addEventListener("DOMContentLoaded", () => {
  if (getSavedPin()) loadTicketInitialData();
  else showAlert("Masukkan PIN di pojok kanan atas lalu klik Connect.", true);
});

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

async function loadTicketInitialData() {
  try {
    showAlert("Memuat data tim & tiket Open...", false);
    const res = await callApi("getInitialData");

    document.querySelectorAll(".member-select").forEach(sel => {
      sel.innerHTML = res.members.map(m => `<option value="${m}">${m}</option>`).join("");
    });
    document.querySelectorAll(".member-select-opt").forEach(sel => {
      sel.innerHTML = `<option value="">-- Kosong / Tidak Ada --</option>` +
        res.members.map(m => `<option value="${m}">${m}</option>`).join("");
    });

    openTicketsData = res.openTickets || [];
    const uSelect = document.getElementById("u_select");
    uSelect.innerHTML = openTicketsData.length === 0
      ? `<option value="">Tidak ada tiket Open ditemukan</option>`
      : `<option value="">-- Pilih Ticket Number --</option>` +
        openTicketsData.map((t, idx) => `<option value="${idx}">${t.ticketNumber} | ${t.serviceImpact || t.ne || '-'} (${t.status})</option>`).join("");

    showAlert("Terhubung! Siap input atau update tiket.", false);
  } catch (err) {
    showAlert(err.message, true);
  }
}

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

    showAlert("Teks broadcast berhasil dibaca! Cek & pilih L1 Open lalu simpan.", false);
  } else if (ticketId) {
    const foundIdx = openTicketsData.findIndex(t => t.ticketNumber.toLowerCase() === ticketId.toLowerCase());
    if (foundIdx !== -1) {
      document.getElementById("u_select").value = foundIdx;
      fillTicketDetail();
      if (clearTime) {
        document.getElementById("u_endtime").value = clearTime;
        const stEl = document.getElementById("u_status");
        stEl.value = "Closed";
        syncBadge(stEl, "st-");
      }
      showAlert("Tiket " + ticketId + " ditemukan! Lengkapi Action & PIC lalu klik Update.", false);
    } else {
      showAlert("Tiket " + ticketId + " tidak ditemukan di daftar tiket Open.", true);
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
}

async function handleNewTicket(e) {
  e.preventDefault();
  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("submitNewTicket", {
      ticketNumber: document.getElementById("t_number").value,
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
    clearPaste();
    loadTicketInitialData();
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
  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("updateTicket", {
      rowNum: t.rowNum,
      ticketNumber: t.ticketNumber,
      serviceImpact: document.getElementById("u_impact").value,
      status: document.getElementById("u_status").value,
      endTime: document.getElementById("u_endtime").value,
      l2Open: document.getElementById("u_l2open").value,
      l2Closed: document.getElementById("u_l2closed").value,
      l1Closed: document.getElementById("u_l1closed").value,
      problem: document.getElementById("u_problem").value,
      action: document.getElementById("u_action").value,
      remark: document.getElementById("u_remark").value
    });
    showAlert(res.message, false);
    form.reset();
    clearPaste();
    loadTicketInitialData();
  } catch (err) {
    showAlert(err.message, true);
  }
  setLoading(form, false);
}

// --- UI Helpers ---
function syncBadge(el, prefix) {
  if (!el) return;
  el.className = prefix + el.value;
}

function fillNow(inputId) {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const el = document.getElementById(inputId);
  if (el) el.value = now.toISOString().slice(0, 16);
}
