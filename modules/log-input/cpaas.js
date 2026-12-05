/**
 * modules/log-input/cpaas.js
 * Quick Paste CPaaS (24H / 7D / BOTH) + Live Verification Spreadsheet
 */

let parsedState = null;

document.addEventListener('DOMContentLoaded', () => {
  initCpaasPage();

  if (typeof renderLayout === 'function') {
    renderLayout('Laporan CPaaS', 'cpaas', () => {
      loadSavedAndRemotePic_();
      loadRecentCpaas_();
    });
  }
});

function initCpaasPage() {
  const qpInput = document.getElementById('quickPasteInput');
  const noteInput = document.getElementById('noteOverride');

  qpInput.addEventListener('input', parseQuickPaste_);
  qpInput.addEventListener('paste', () => setTimeout(parseQuickPaste_, 40));
  noteInput.addEventListener('input', () => {
    if (parsedState) {
      parsedState.note = noteInput.value.trim();
      renderPreview_();
    }
  });

  document.getElementById('btnClearQp').addEventListener('click', resetQuickPaste_);
  document.getElementById('btnSubmit').addEventListener('click', submitCpaasReport_);
  document.getElementById('btnRefreshLive').addEventListener('click', loadRecentCpaas_);
}

/* ==================== QUICK PASTE PARSER ==================== */

function parseQuickPaste_() {
  const raw = document.getElementById('quickPasteInput').value.trim();
  const btnSubmit = document.getElementById('btnSubmit');

  if (!raw) {
    resetQuickPaste_();
    return;
  }

  // 1. Ambil Waktu Cek dari PERIODE (tanggal/jam akhir), fallback ke waktu sekarang
  const dtMatches = raw.match(/\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}(?::\d{2})?/g);
  let waktuCek = formatDmyHms_(new Date());
  if (dtMatches && dtMatches.length > 0) {
    waktuCek = dtMatches[dtMatches.length - 1];
    if (waktuCek.length === 16) waktuCek += ':00';
  }

  // 2. Deteksi PIC jika ada di teks
  const picMatch = raw.match(/PIC\s*[:\-]\s*([^\n\r]+)/i);
  if (picMatch) {
    document.getElementById('picSelect').value = picMatch[1].trim();
  }

  // 3. Deteksi REMARK / NOTE
  const remarkMatch = raw.match(/(?:REMARK|NOTE)\s*:\s*([^\n\r]+)/i);
  const remarkFromText = remarkMatch ? remarkMatch[1].trim() : '';
  const noteInput = document.getElementById('noteOverride');
  if (remarkFromText && !noteInput.value.trim()) {
    noteInput.value = remarkFromText;
  }

  // 4. Deteksi target 24H / 7D / BOTH
  const has24 = /24\s*(hours?|jam|h)/i.test(raw);
  const has7 = /7\s*(days?|hari|d)/i.test(raw);

  const extractMetrics = (text) => {
    const cleanNum = (m) => m ? m[1].replace(/[.,](?=\d{3}\b)/g, '').replace(/,/g, '') : '';
    const cleanPct = (m) => m ? parseFloat(m[1].replace(',', '.')).toFixed(2) : '';

    const total = text.match(/Total\s*Call\s*Attempts[^\n:]*:\s*([\d.,]+)/i);
    const avg = text.match(/(?:Avg|Average)\s*Success\s*Rate[^\n:]*:\s*([\d.,]+)/i);
    const hrAtt = text.match(/Call\s*Attempts\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^\n:]*:\s*([\d.,]+)/i);
    const hrRate = text.match(/Success\s*Rate\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^\n:]*:\s*([\d.,]+)/i);

    if (!total || !avg || !hrAtt || !hrRate) return null;
    return {
      totalAttempts: cleanNum(total),
      avgRate: cleanPct(avg),
      hourAttempts: cleanNum(hrAtt),
      hourRate: cleanPct(hrRate)
    };
  };

  let data24h = null;
  let data7d = null;
  let targetSheet = '';

  if (has24 && has7) {
    const idx24 = raw.search(/24\s*(hours?|jam|h)/i);
    const idx7 = raw.search(/7\s*(days?|hari|d)/i);
    const block24 = idx24 < idx7 ? raw.slice(idx24, idx7) : raw.slice(idx24);
    const block7 = idx7 < idx24 ? raw.slice(idx7, idx24) : raw.slice(idx7);

    data24h = extractMetrics(block24);
    data7d = extractMetrics(block7);
    if (data24h && data7d) targetSheet = 'BOTH';
    else if (data24h) targetSheet = '24H';
    else if (data7d) targetSheet = '7D';
  } else if (has7) {
    data7d = extractMetrics(raw);
    if (data7d) targetSheet = '7D';
  } else {
    data24h = extractMetrics(raw);
    if (data24h) targetSheet = '24H';
  }

  if (!targetSheet) {
    parsedState = null;
    btnSubmit.disabled = true;
    document.getElementById('parsedPreview').classList.add('hidden');
    setQpBadge_('Format belum lengkap / belum terbaca', 'badge-warn');
    return;
  }

  const parsedDate = parseDmyHms_(waktuCek);
  const shift = (parsedDate.getHours() >= 6 && parsedDate.getHours() < 18) ? 1 : 2;

  parsedState = {
    targetSheet,
    waktuCek,
    shift,
    data24h,
    data7d,
    note: noteInput.value.trim() || remarkFromText
  };

  const labelMap = {
    BOTH: 'Siap Kirim: 24H & 7D',
    '24H': 'Siap Kirim: 24 Hours',
    '7D': 'Siap Kirim: 7 Days'
  };
  setQpBadge_(labelMap[targetSheet], 'badge-ok');
  btnSubmit.disabled = false;
  renderPreview_();
}

function renderPreview_() {
  const box = document.getElementById('parsedPreview');
  if (!parsedState) {
    box.classList.add('hidden');
    return;
  }

  const { waktuCek, shift, data24h, data7d, note } = parsedState;
  const endDate = parseDmyHms_(waktuCek);
  const p24 = `${formatDmyHms_(new Date(endDate.getTime() - 86400000))} - ${waktuCek} WIB`;
  const p7 = `${formatDmyHms_(new Date(endDate.getTime() - 7 * 86400000))} - ${waktuCek} WIB`;

  const isDegraded = (d) => d && (parseFloat(d.avgRate) < 98 || parseFloat(d.hourRate) < 98);
  const deg = isDegraded(data24h) || isDegraded(data7d);
  const finalNote = note || (deg ? '⚠️ WAJIB ISI CATATAN DEGRADASI (< 98%)' : 'Normal, No Issue Performance (Success Rate >= 98%)');

  let html = `
    <div class="preview-head">
      <strong>Hasil Parse</strong>
      <span class="badge-pill ${deg ? 'badge-warn' : 'badge-ok'}">Shift ${shift} &middot; ${waktuCek}</span>
    </div>
  `;

  if (data24h) {
    html += `
      <div class="preview-block">
        <div><strong>24 Hours</strong> (${p24})</div>
        <div>Total: <strong>${data24h.totalAttempts}</strong> | Avg: <strong>${data24h.avgRate}%</strong> | /Hr: <strong>${data24h.hourAttempts}</strong> | Rate/Hr: <strong>${data24h.hourRate}%</strong></div>
      </div>
    `;
  }

  if (data7d) {
    html += `
      <div class="preview-block">
        <div><strong>7 Days</strong> (${p7})</div>
        <div>Total: <strong>${data7d.totalAttempts}</strong> | Avg: <strong>${data7d.avgRate}%</strong> | /Hr: <strong>${data7d.hourAttempts}</strong> | Rate/Hr: <strong>${data7d.hourRate}%</strong></div>
      </div>
    `;
  }

  html += `<div class="preview-note"><strong>Note:</strong> ${finalNote}</div>`;

  box.innerHTML = html;
  box.classList.remove('hidden');
}

function resetQuickPaste_() {
  parsedState = null;
  document.getElementById('quickPasteInput').value = '';
  document.getElementById('noteOverride').value = '';
  document.getElementById('parsedPreview').classList.add('hidden');
  document.getElementById('btnSubmit').disabled = true;
  setQpBadge_('Menunggu Paste', 'badge-info');
}

function setQpBadge_(text, cls) {
  const el = document.getElementById('qpStatus');
  el.textContent = text;
  el.className = 'badge-pill ' + cls;
}

/* ==================== SUBMIT KE SPREADSHEET ==================== */

async function submitCpaasReport_() {
  if (!parsedState) return;

  const pic = document.getElementById('picSelect').value.trim();
  if (!pic) {
    alert('Nama PIC wajib diisi.');
    document.getElementById('picSelect').focus();
    return;
  }

  const noteVal = document.getElementById('noteOverride').value.trim() || parsedState.note || '';
  const checkDeg = (d) => d && (parseFloat(d.avgRate) < 98 || parseFloat(d.hourRate) < 98);
  if ((checkDeg(parsedState.data24h) || checkDeg(parsedState.data7d)) && !noteVal) {
    alert('Success Rate di bawah 98%. Wajib isi Catatan / Remark degradasi dulu.');
    document.getElementById('noteOverride').focus();
    return;
  }

  const btn = document.getElementById('btnSubmit');
  btn.disabled = true;
  btn.textContent = 'Mengirim ke Spreadsheet...';

  try {
    const caller = getApiCaller_();
    if (!caller) throw new Error('Fungsi API tidak ditemukan di api.js');

    const payload = {
      targetSheet: parsedState.targetSheet,
      waktuCek: parsedState.waktuCek,
      pic: pic,
      note: noteVal,
      data24h: parsedState.data24h,
      data7d: parsedState.data7d
    };

    const res = await caller('submitCpaas', payload);
    if (res && res.status === 'success') {
      resetQuickPaste_();
      setQpBadge_('Berhasil Masuk Spreadsheet!', 'badge-ok');
      await loadRecentCpaas_();
    } else {
      alert('Gagal: ' + (res?.message || 'Respons tidak dikenal'));
      btn.disabled = false;
    }
  } catch (err) {
    alert('Error koneksi GAS: ' + err.message);
    btn.disabled = false;
  } finally {
    btn.textContent = 'Kirim ke Spreadsheet';
  }
}

/* ==================== LIVE SPREADSHEET (24H & 7D) ==================== */

async function loadRecentCpaas_() {
  const btn = document.getElementById('btnRefreshLive');
  const b24 = document.getElementById('liveBadge24');
  const b7 = document.getElementById('liveBadge7');

  btn.disabled = true;
  btn.textContent = 'Memuat...';

  try {
    const caller = getApiCaller_();
    if (!caller) throw new Error('api.js tidak ditemukan');

    const res = await caller('getRecentCpaas', { limit: 3 });
    if (res && res.status === 'success' && res.data) {
      renderLiveList_('liveFeed24', 'liveBadge24', res.data.cpaas24h || []);
      renderLiveList_('liveFeed7', 'liveBadge7', res.data.cpaas7d || []);
    } else {
      b24.textContent = 'Error';
      b7.textContent = 'Error';
    }
  } catch (err) {
    document.getElementById('liveFeed24').innerHTML = `<div class="live-empty">Gagal konek GAS (${err.message})</div>`;
    document.getElementById('liveFeed7').innerHTML = `<div class="live-empty">Gagal konek GAS (${err.message})</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Refresh';
  }
}

function renderLiveList_(containerId, badgeId, rows) {
  const container = document.getElementById(containerId);
  const badge = document.getElementById(badgeId);

  if (!rows.length) {
    badge.textContent = 'Kosong';
    badge.className = 'badge-pill badge-info';
    container.innerHTML = '<div class="live-empty">Belum ada data di sheet ini.</div>';
    return;
  }

  badge.textContent = `Last Row #${rows[0].row}`;
  badge.className = 'badge-pill badge-ok';

  container.innerHTML = rows.map((r, i) => `
    <div class="live-item ${i === 0 ? 'live-item-latest' : ''}">
      <div class="live-item-head">
        <span>Row #${r.row} &middot; ${r.date} (S${r.shift})</span>
        <span class="badge-pill badge-ok">${r.pic || '-'}</span>
      </div>
      <div class="live-periode">${r.periode}</div>
      <div class="live-metrics">
        <div><strong>Total:</strong> ${r.totalAttempts}</div>
        <div><strong>Avg:</strong> ${r.avgRate}</div>
        <div><strong>/Hr:</strong> ${r.hourAttempts}</div>
        <div><strong>Rate/Hr:</strong> ${r.hourRate}</div>
      </div>
      <div class="live-note">${r.note}</div>
    </div>
  `).join('');
}

/* ==================== HELPERS ==================== */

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
    console.warn('Gagal load PIC:', err);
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
