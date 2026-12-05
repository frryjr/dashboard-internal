/**
 * modules/log-input/cpaas.js
 * Quick Paste CPaaS (24H / 7D / BOTH) + Status Submit Simpel & Anti-Duplikat
 */

let parsedState = null;
let recentCache = { cpaas24h: [], cpaas7d: [] };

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
  const qpInput = document.getElementById('quickPasteInput');
  const raw = qpInput.value.trim();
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
    qpInput.classList.remove('has-valid-data');
    btnSubmit.disabled = true;
    document.getElementById('parsedPreview').classList.add('hidden');
    hideDupAlert_();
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

  qpInput.classList.add('has-valid-data');

  const labelMap = {
    BOTH: 'Siap Kirim: 24H & 7D',
    '24H': 'Siap Kirim: 24 Hours',
    '7D': 'Siap Kirim: 7 Days'
  };
  setQpBadge_(labelMap[targetSheet], 'badge-ok');
  btnSubmit.disabled = false;
  renderPreview_();
  checkDuplicate_();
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
  const qpInput = document.getElementById('quickPasteInput');
  qpInput.value = '';
  qpInput.classList.remove('has-valid-data');
  document.getElementById('noteOverride').value = '';
  document.getElementById('parsedPreview').classList.add('hidden');
  document.getElementById('btnSubmit').disabled = true;
  hideDupAlert_();
  setQpBadge_('Menunggu Paste', 'badge-info');
}

function setQpBadge_(text, cls) {
  const el = document.getElementById('qpStatus');
  if (!el) return;
  el.textContent = text;
  el.className = 'badge-pill ' + cls;
}

/* ==================== CEK DUPLIKAT OTOMATIS ==================== */

function checkDuplicate_() {
  const alertEl = document.getElementById('dupAlert');
  if (!alertEl || !parsedState) return;

  const dateOnly = parsedState.waktuCek.split(' ')[0]; // dd/mm/yyyy
  const shiftNum = String(parsedState.shift);
  const warnings = [];

  const findMatch = (rows) => (rows || []).find((r) => {
    const rowDate = String(r.date || r.tanggal || '');
    const rowShift = String(r.shift || '').replace(/\D/g, '');
    return rowDate.includes(dateOnly) && rowShift === shiftNum;
  });

  if (parsedState.data24h) {
    const m24 = findMatch(recentCache.cpaas24h);
    if (m24) warnings.push(`24 Hours (${dateOnly} Shift ${shiftNum}) sudah disubmit oleh ${m24.pic || '-'}`);
  }

  if (parsedState.data7d) {
    const m7 = findMatch(recentCache.cpaas7d);
    if (m7) warnings.push(`7 Days (${dateOnly} Shift ${shiftNum}) sudah disubmit oleh ${m7.pic || '-'}`);
  }

  if (warnings.length > 0) {
    alertEl.textContent = 'Perhatian: ' + warnings.join(' • ');
    alertEl.classList.remove('hidden');
  } else {
    alertEl.classList.add('hidden');
  }
}

function hideDupAlert_() {
  const alertEl = document.getElementById('dupAlert');
  if (alertEl) alertEl.classList.add('hidden');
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

/* ==================== LIVE STATUS & RIWAYAT SIMPEL ==================== */

async function loadRecentCpaas_() {
  const btn = document.getElementById('btnRefreshLive');
  const b24 = document.getElementById('liveBadge24');
  const b7 = document.getElementById('liveBadge7');

  btn.disabled = true;
  btn.textContent = 'Memuat...';

  try {
    const caller = getApiCaller_();
    if (!caller) throw new Error('api.js tidak ditemukan');

    const res = await caller('getRecentCpaas', { limit: 5 });
    if (res && res.status === 'success' && res.data) {
      recentCache.cpaas24h = res.data.cpaas24h || [];
      recentCache.cpaas7d = res.data.cpaas7d || [];

      updateStatusCard_('24h', recentCache.cpaas24h);
      updateStatusCard_('7d', recentCache.cpaas7d);

      // Re-cek duplikat kalau user udah sempat paste sebelum live selesai load
      if (parsedState) checkDuplicate_();
    } else {
      if (b24) b24.textContent = 'Error';
      if (b7) b7.textContent = 'Error';
    }
  } catch (err) {
    const errHtml = `<div class="noc-helper">Gagal konek GAS (${err.message})</div>`;
    const f24 = document.getElementById('liveFeed24');
    const f7 = document.getElementById('liveFeed7');
    if (f24) f24.innerHTML = errHtml;
    if (f7) f7.innerHTML = errHtml;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Refresh';
  }
}

function getCurrentShiftInfo_() {
  const now = new Date();
  const totalMin = now.getHours() * 60 + now.getMinutes();
  const isShift1 = totalMin >= 390 && totalMin < 1110; // 06:30 - 18:30 WIB

  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  return {
    todayStr: `${dd}/${mm}/${yyyy}`,
    shiftNum: isShift1 ? '1' : '2',
    shiftLabel: isShift1 ? 'Shift 1' : 'Shift 2',
    timeStr: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  };
}

function updateStatusCard_(type, rows) {
  const cardEl = document.getElementById(type === '24h' ? 'status24' : 'status7');
  const badgeEl = document.getElementById(type === '24h' ? 'liveBadge24' : 'liveBadge7');
  const entryEl = document.getElementById(type === '24h' ? 'lastEntry24' : 'lastEntry7');
  const updatedEl = document.getElementById('liveUpdatedAt');
  const feedId = type === '24h' ? 'liveFeed24' : 'liveFeed7';

  const { todayStr, shiftNum, shiftLabel, timeStr } = getCurrentShiftInfo_();
  if (updatedEl) updatedEl.textContent = `Cek terakhir: ${timeStr} WIB (${shiftLabel})`;

  if (cardEl) cardEl.classList.remove('is-done', 'is-pending');

  if (!rows || rows.length === 0) {
    if (cardEl) cardEl.classList.add('is-pending');
    if (badgeEl) badgeEl.textContent = 'Belum Submit';
    if (entryEl) entryEl.textContent = 'Belum ada data di sheet.';
    renderSimpleHistory_(feedId, []);
    return;
  }

  const latest = rows[0];
  const latestDate = String(latest.date || latest.tanggal || '-');
  const latestShiftNum = String(latest.shift || '').replace(/\D/g, '');
  const latestPic = latest.pic || '-';

  const isSubmittedThisShift = latestDate.includes(todayStr) && latestShiftNum === shiftNum;

  if (isSubmittedThisShift) {
    if (cardEl) cardEl.classList.add('is-done');
    if (badgeEl) badgeEl.textContent = 'Sudah Submit';
  } else {
    if (cardEl) cardEl.classList.add('is-pending');
    if (badgeEl) badgeEl.textContent = 'Belum Submit';
  }

  // Ringkasan 1 baris: Tanggal + PIC aja
  if (entryEl) entryEl.textContent = `${latestDate} • oleh ${latestPic}`;

  // Render riwayat lipatnya (Tanggal + PIC)
  renderSimpleHistory_(feedId, rows);
}

function renderSimpleHistory_(containerId, rows) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (!rows || rows.length === 0) {
    el.innerHTML = `<div class="noc-helper">Belum ada riwayat</div>`;
    return;
  }

  el.className = 'noc-simple-list';
  el.innerHTML = rows.slice(0, 5).map((r) => {
    const tgl = r.date || r.tanggal || '-';
    const pic = r.pic || '-';
    return `
      <div class="noc-simple-row">
        <span class="noc-simple-date">${tgl}</span>
        <span class="noc-simple-pic">${pic}</span>
      </div>
    `;
  }).join('');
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
