/**
 * modules/log-input/cpaas.js
 * Quick Paste + Form Laporan CPaaS + Live Data Spreadsheet
 */

let liveCache = { cpaas24h: [], cpaas7d: [] };
let activeLiveTab = '24H';

document.addEventListener('DOMContentLoaded', () => {
  initCpaasPage();

  if (typeof renderLayout === 'function') {
    // Urutan sesuai sidebar.js: (pageTitle, activeId, onPinConnected)
    renderLayout('Laporan CPaaS', 'cpaas', () => {
      loadSavedAndRemotePic_();
      loadRecentCpaas_();
    });
  }
});

function initCpaasPage() {
  const form = document.getElementById('cpaasForm');
  const targetBtns = document.querySelectorAll('#targetTabs .target-btn');
  const waktuInput = document.getElementById('waktuCek');
  const qpInput = document.getElementById('quickPasteInput');

  setWaktuSekarang_();

  // Quick Paste: otomatis parse saat paste atau klik tombol
  qpInput.addEventListener('paste', () => setTimeout(parseQuickPaste_, 50));
  document.getElementById('btnParseQp').addEventListener('click', parseQuickPaste_);
  document.getElementById('btnClearQp').addEventListener('click', () => {
    qpInput.value = '';
    setQpBadge_('Auto-Detect 24H / 7D', 'badge-info');
  });

  // Target Sheet Switcher
  targetBtns.forEach((btn) => {
    btn.addEventListener('click', () => setTargetSheet_(btn.dataset.target));
  });

  // Waktu & Live Validasi Rate
  document.getElementById('btnNow').addEventListener('click', setWaktuSekarang_);
  waktuInput.addEventListener('input', updateShiftAndPeriodePreview_);
  ['avgRate24', 'hourRate24', 'avgRate7', 'hourRate7'].forEach((id) => {
    document.getElementById(id).addEventListener('input', evaluateRates_);
  });

  // Live Feed Tabs & Refresh
  document.querySelectorAll('.live-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.live-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeLiveTab = tab.dataset.live;
      renderLiveFeed_();
    });
  });
  document.getElementById('btnRefreshLive').addEventListener('click', loadRecentCpaas_);

  // Submit Form
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitCpaasReport_();
  });

  toggleTargetSections_();
}

/* ==================== QUICK PASTE PARSER ==================== */

function parseQuickPaste_() {
  const raw = document.getElementById('quickPasteInput').value.trim();
  if (!raw) return;

  // 1. Deteksi Waktu Cek (ambil tanggal/jam terakhir jika ada rentang)
  const dtMatches = raw.match(/\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}(?::\d{2})?/g);
  if (dtMatches && dtMatches.length > 0) {
    let lastDt = dtMatches[dtMatches.length - 1];
    if (lastDt.length === 16) lastDt += ':00';
    document.getElementById('waktuCek').value = lastDt;
    updateShiftAndPeriodePreview_();
  }

  // 2. Deteksi PIC jika tertulis
  const picMatch = raw.match(/PIC\s*[:\-]\s*([^\n\r]+)/i);
  if (picMatch) {
    document.getElementById('picSelect').value = picMatch[1].trim();
  }

  // 3. Pisahkan blok 24 Hours & 7 Days jika keduanya ada
  const has24 = /24\s*(hours?|jam|h)/i.test(raw);
  const has7 = /7\s*(days?|hari|d)/i.test(raw);

  const extractMetrics = (text) => {
    const cleanNum = (m) => m ? m[1].replace(/[.,](?=\d{3}\b)/g, '').replace(/,/g, '') : '';
    const cleanPct = (m) => m ? parseFloat(m[1].replace(',', '.')).toFixed(2) : '';

    const total = text.match(/Total\s*Call\s*Attempts[^0-9]*([\d.,]+)/i);
    const avg = text.match(/(?:Avg|Average)\s*Success\s*Rate[^0-9]*([\d.,]+)/i);
    const hrAtt = text.match(/Call\s*Attempts\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^0-9]*([\d.,]+)/i);
    const hrRate = text.match(/Success\s*Rate\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^0-9]*([\d.,]+)/i);

    return {
      total: cleanNum(total),
      avg: cleanPct(avg),
      hrAtt: cleanNum(hrAtt),
      hrRate: cleanPct(hrRate)
    };
  };

  let filled24 = false;
  let filled7 = false;

  if (has24 && has7) {
    const idx24 = raw.search(/24\s*(hours?|jam|h)/i);
    const idx7 = raw.search(/7\s*(days?|hari|d)/i);
    const block24 = idx24 < idx7 ? raw.slice(idx24, idx7) : raw.slice(idx24);
    const block7 = idx7 < idx24 ? raw.slice(idx7, idx24) : raw.slice(idx7);

    filled24 = fillFields_('24', extractMetrics(block24));
    filled7 = fillFields_('7', extractMetrics(block7));
    setTargetSheet_('BOTH');
  } else if (has7 && !has24) {
    filled7 = fillFields_('7', extractMetrics(raw));
    setTargetSheet_('7D');
  } else {
    filled24 = fillFields_('24', extractMetrics(raw));
    setTargetSheet_('24H');
  }

  evaluateRates_();

  if (filled24 || filled7) {
    const label = (filled24 && filled7) ? 'Terdeteksi: 24H & 7D' : (filled24 ? 'Terdeteksi: 24 Hours' : 'Terdeteksi: 7 Days');
    setQpBadge_(label, 'badge-ok');
  } else {
    setQpBadge_('Format belum terbaca — cek manual', 'badge-warn');
  }
}

function fillFields_(suffix, m) {
  let ok = false;
  if (m.total) { document.getElementById('total' + suffix).value = m.total; ok = true; }
  if (m.avg) { document.getElementById('avgRate' + suffix).value = m.avg; ok = true; }
  if (m.hrAtt) { document.getElementById('hourAtt' + suffix).value = m.hrAtt; ok = true; }
  if (m.hrRate) { document.getElementById('hourRate' + suffix).value = m.hrRate; ok = true; }
  return ok;
}

function setQpBadge_(text, cls) {
  const el = document.getElementById('qpStatus');
  el.textContent = text;
  el.className = 'badge-pill ' + cls;
}

/* ==================== LIVE SPREADSHEET FEED ==================== */

async function loadRecentCpaas_() {
  const container = document.getElementById('liveFeedContainer');
  const btn = document.getElementById('btnRefreshLive');
  btn.textContent = 'Memuat...';
  btn.disabled = true;

  try {
    const caller = getApiCaller_();
    if (!caller) throw new Error('api.js tidak ditemukan');

    const res = await caller('getRecentCpaas', { limit: 5 });
    if (res && res.status === 'success' && res.data) {
      liveCache = res.data;
      renderLiveFeed_();
    } else {
      container.innerHTML = `<div class="live-empty">Gagal memuat: ${res?.message || 'Unknown error'}</div>`;
    }
  } catch (err) {
    container.innerHTML = `<div class="live-empty">Belum bisa konek ke GAS (${err.message})</div>`;
  } finally {
    btn.textContent = 'Refresh';
    btn.disabled = false;
  }
}

function renderLiveFeed_() {
  const container = document.getElementById('liveFeedContainer');
  const rows = activeLiveTab === '24H' ? (liveCache.cpaas24h || []) : (liveCache.cpaas7d || []);

  if (!rows.length) {
    container.innerHTML = '<div class="live-empty">Belum ada data di tab ini.</div>';
    return;
  }

  container.innerHTML = rows.map((r) => `
    <div class="live-item">
      <div class="live-item-head">
        <span>Row #${r.row} &middot; ${r.date} (Shift ${r.shift})</span>
        <span class="badge-pill badge-ok">${r.pic || '-'}</span>
      </div>
      <div style="color:#6b7280; font-size:11px;">${r.periode}</div>
      <div class="live-metrics">
        <div><strong>Total:</strong> ${r.totalAttempts}</div>
        <div><strong>Avg Rate:</strong> ${r.avgRate}</div>
        <div><strong>/Hour:</strong> ${r.hourAttempts}</div>
        <div><strong>Rate/Hr:</strong> ${r.hourRate}</div>
      </div>
      <div class="live-note"><strong>Note:</strong> ${r.note}</div>
    </div>
  `).join('');
}

/* ==================== FORM & SUBMIT ==================== */

function setTargetSheet_(val) {
  document.getElementById('targetSheet').value = val;
  document.querySelectorAll('#targetTabs .target-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.target === val);
  });
  toggleTargetSections_();
}

function toggleTargetSections_() {
  const target = document.getElementById('targetSheet').value;
  const show24 = target === '24H' || target === 'BOTH';
  const show7 = target === '7D' || target === 'BOTH';

  document.getElementById('section24h').classList.toggle('hidden', !show24);
  document.getElementById('section7d').classList.toggle('hidden', !show7);

  ['total24', 'avgRate24', 'hourAtt24', 'hourRate24'].forEach((id) => {
    document.getElementById(id).required = show24;
  });
  ['total7', 'avgRate7', 'hourAtt7', 'hourRate7'].forEach((id) => {
    document.getElementById(id).required = show7;
  });
}

function setWaktuSekarang_() {
  document.getElementById('waktuCek').value = formatDmyHms_(new Date());
  updateShiftAndPeriodePreview_();
}

function updateShiftAndPeriodePreview_() {
  const parsed = parseDmyHms_(document.getElementById('waktuCek').value.trim());
  const shiftBadge = document.getElementById('shiftBadge');
  const prev24 = document.getElementById('prev24');
  const prev7 = document.getElementById('prev7');

  if (!parsed) {
    shiftBadge.textContent = 'Format Waktu Salah';
    shiftBadge.className = 'badge-pill badge-warn';
    prev24.textContent = '-';
    prev7.textContent = '-';
    return;
  }

  const h = parsed.getHours();
  const shift = (h >= 6 && h < 18) ? 1 : 2;
  shiftBadge.textContent = `Shift ${shift} (${shift === 1 ? '06:00-17:59' : '18:00-05:59'} WIB)`;
  shiftBadge.className = 'badge-pill badge-ok';

  prev24.textContent = `${formatDmyHms_(new Date(parsed.getTime() - 86400000))} - ${formatDmyHms_(parsed)} WIB`;
  prev7.textContent = `${formatDmyHms_(new Date(parsed.getTime() - 7 * 86400000))} - ${formatDmyHms_(parsed)} WIB`;
}

function evaluateRates_() {
  const target = document.getElementById('targetSheet').value;
  const noteInput = document.getElementById('noteInput');
  const noteHint = document.getElementById('noteHint');

  const checkPair = (avgId, hourId, badgeId) => {
    const a = parseFloat(document.getElementById(avgId).value);
    const h = parseFloat(document.getElementById(hourId).value);
    const badge = document.getElementById(badgeId);
    if (isNaN(a) && isNaN(h)) {
      badge.textContent = 'Menunggu angka';
      badge.className = 'badge-pill badge-ok';
      return false;
    }
    const deg = (!isNaN(a) && a < 98) || (!isNaN(h) && h < 98);
    badge.textContent = deg ? 'Degradasi (< 98%)' : 'Normal (>= 98%)';
    badge.className = deg ? 'badge-pill badge-warn' : 'badge-pill badge-ok';
    return deg;
  };

  const deg24 = (target === '24H' || target === 'BOTH') ? checkPair('avgRate24', 'hourRate24', 'status24') : false;
  const deg7 = (target === '7D' || target === 'BOTH') ? checkPair('avgRate7', 'hourRate7', 'status7') : false;

  const needNote = deg24 || deg7;
  noteInput.required = needNote;
  noteInput.classList.toggle('note-alert', needNote);
  noteHint.textContent = needNote
    ? 'Success Rate di bawah 98% — wajib tulis catatan degradasi/issue!'
    : 'Otomatis normal jika semua rate minimal 98%';
  noteHint.style.color = needNote ? '#dc2626' : '#6b7280';
}

async function loadSavedAndRemotePic_() {
  const picInput = document.getElementById('picSelect');
  const datalist = document.getElementById('picList');
  const savedPic = (typeof getSavedUser === 'function' && getSavedUser())
    ? getSavedUser()
    : (localStorage.getItem('noc_active_pic') || '');
  if (savedPic) picInput.value = savedPic;

  try {
    const caller = getApiCaller_();
    if (!caller) return;
    const res = await caller('getInitialData', {});
    const list = res?.pics || res?.data?.pics || [];
    datalist.innerHTML = list.map((name) => `<option value="${name}"></option>`).join('');
  } catch (err) {
    console.warn('Gagal load daftar PIC:', err);
  }
}

async function submitCpaasReport_() {
  const btn = document.getElementById('btnSubmit');
  const target = document.getElementById('targetSheet').value;
  const waktuCek = document.getElementById('waktuCek').value.trim();

  if (!parseDmyHms_(waktuCek)) {
    alert('Format Waktu Cek harus DD/MM/YYYY HH:MM:SS');
    return;
  }

  const payload = {
    targetSheet: target,
    waktuCek: waktuCek,
    pic: document.getElementById('picSelect').value.trim(),
    note: document.getElementById('noteInput').value.trim(),
    data24h: (target === '24H' || target === 'BOTH') ? {
      totalAttempts: document.getElementById('total24').value,
      avgRate: Number(document.getElementById('avgRate24').value).toFixed(2),
      hourAttempts: document.getElementById('hourAtt24').value,
      hourRate: Number(document.getElementById('hourRate24').value).toFixed(2)
    } : null,
    data7d: (target === '7D' || target === 'BOTH') ? {
      totalAttempts: document.getElementById('total7').value,
      avgRate: Number(document.getElementById('avgRate7').value).toFixed(2),
      hourAttempts: document.getElementById('hourAtt7').value,
      hourRate: Number(document.getElementById('hourRate7').value).toFixed(2)
    } : null
  };

  btn.disabled = true;
  btn.textContent = 'Menyimpan ke Spreadsheet...';

  try {
    const caller = getApiCaller_();
    if (!caller) throw new Error('Fungsi API tidak ditemukan di api.js');

    const res = await caller('submitCpaas', payload);
    if (res && res.status === 'success') {
      alert(res.message || 'Laporan CPaaS berhasil disimpan.');
      document.getElementById('noteInput').value = '';
      document.getElementById('quickPasteInput').value = '';
      await loadRecentCpaas_();
    } else {
      alert('Gagal: ' + (res?.message || 'Respons tidak dikenal'));
    }
  } catch (err) {
    alert('Error koneksi GAS: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Laporan CPaaS';
  }
}

function getApiCaller_() {
  if (typeof apiPost === 'function') return apiPost;
  if (typeof callApi === 'function') return callApi;
  return null;
}

function parseDmyHms_(str) {
  const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6]));
  return isNaN(d.getTime()) ? null : d;
}

function formatDmyHms_(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
