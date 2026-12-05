/**
 * modules/log-input/cpaas.js
 * Logika form Laporan CPaaS (24 Hours & 7 Days)
 */

document.addEventListener('DOMContentLoaded', () => {
  // Render sidebar & topbar global
  if (typeof renderLayout === 'function') {
    renderLayout({
      title: 'Laporan CPaaS',
      subtitle: 'Input monitoring 24 Hours & 7 Days',
      activeMenu: 'cpaas'
    });
  }

  initCpaasPage();
});

function initCpaasPage() {
  const form = document.getElementById('cpaasForm');
  const targetBtns = document.querySelectorAll('#targetTabs .target-btn');
  const targetInput = document.getElementById('targetSheet');
  const waktuInput = document.getElementById('waktuCek');
  const btnNow = document.getElementById('btnNow');
  const picInput = document.getElementById('picSelect');
  const noteInput = document.getElementById('noteInput');

  // 1. Set waktu awal ke WIB sekarang & load PIC tersimpan
  setWaktuSekarang_();
  loadSavedAndRemotePic_();

  // 2. Event ganti Target Sheet
  targetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      targetBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      targetInput.value = btn.dataset.target;
      toggleTargetSections_();
      evaluateRates_();
    });
  });

  // 3. Event tombol Sekarang & perubahan waktu
  btnNow.addEventListener('click', setWaktuSekarang_);
  waktuInput.addEventListener('input', updateShiftAndPeriodePreview_);

  // 4. Live validasi ambang 98% saat angka persen diubah
  ['avgRate24', 'hourRate24', 'avgRate7', 'hourRate7'].forEach((id) => {
    document.getElementById(id).addEventListener('input', evaluateRates_);
  });

  // 5. Submit Form
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitCpaasReport_();
  });

  toggleTargetSections_();
}

function toggleTargetSections_() {
  const target = document.getElementById('targetSheet').value;
  const sec24 = document.getElementById('section24h');
  const sec7 = document.getElementById('section7d');

  const show24 = target === '24H' || target === 'BOTH';
  const show7 = target === '7D' || target === 'BOTH';

  sec24.classList.toggle('hidden', !show24);
  sec7.classList.toggle('hidden', !show7);

  ['total24', 'avgRate24', 'hourAtt24', 'hourRate24'].forEach((id) => {
    document.getElementById(id).required = show24;
  });
  ['total7', 'avgRate7', 'hourAtt7', 'hourRate7'].forEach((id) => {
    document.getElementById(id).required = show7;
  });
}

function setWaktuSekarang_() {
  const now = new Date();
  document.getElementById('waktuCek').value = formatDmyHms_(now);
  updateShiftAndPeriodePreview_();
}

function updateShiftAndPeriodePreview_() {
  const raw = document.getElementById('waktuCek').value.trim();
  const parsed = parseDmyHms_(raw);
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

  const hour = parsed.getHours();
  const shift = (hour >= 6 && hour < 18) ? 1 : 2;
  shiftBadge.textContent = `Shift ${shift} (${shift === 1 ? '06:00-17:59' : '18:00-05:59'} WIB)`;
  shiftBadge.className = 'badge-pill badge-ok';

  const start24 = new Date(parsed.getTime() - 24 * 60 * 60 * 1000);
  const start7 = new Date(parsed.getTime() - 7 * 24 * 60 * 60 * 1000);

  prev24.textContent = `${formatDmyHms_(start24)} - ${formatDmyHms_(parsed)} WIB`;
  prev7.textContent = `${formatDmyHms_(start7)} - ${formatDmyHms_(parsed)} WIB`;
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
    const degraded = (!isNaN(a) && a < 98) || (!isNaN(h) && h < 98);
    badge.textContent = degraded ? 'Degradasi (< 98%)' : 'Normal (>= 98%)';
    badge.className = degraded ? 'badge-pill badge-warn' : 'badge-pill badge-ok';
    return degraded;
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

  // Ambil PIC aktif dari PIN gate jika tersimpan di localStorage
  const savedPic = localStorage.getItem('noc_active_pic') || localStorage.getItem('active_pic') || '';
  if (savedPic) picInput.value = savedPic;

  // Muat daftar PIC dari GAS (gunakan endpoint getInitialData yang sudah ada)
  try {
    if (typeof apiPost === 'function') {
      const res = await apiPost('getInitialData', {});
      const list = res?.pics || res?.data?.pics || [];
      datalist.innerHTML = list.map((name) => `<option value="${name}"></option>`).join('');
    }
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
    // Sesuaikan dengan nama fungsi wrapper di assets/js/api.js (apiPost / sendRequest)
    const res = await apiPost('submitCpaas', payload);
    if (res && res.status === 'success') {
      alert(res.message || 'Laporan CPaaS berhasil disimpan.');
      document.getElementById('noteInput').value = '';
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
