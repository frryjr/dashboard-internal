// === KONFIGURASI PIN GATE ===
const PIN_LENGTH = 4; // Sesuai SECRET_PIN '1234' di Config.gs
const PIN_STORAGE_KEY = 'noc_dashboard_pin';
const USER_STORAGE_KEY = 'noc_dashboard_user';

function getSavedPin() {
  return localStorage.getItem(PIN_STORAGE_KEY) || '';
}

function getSavedUser() {
  return localStorage.getItem(USER_STORAGE_KEY) || '';
}

// Pakai APP_CONFIG.API_URL sesuai isi config.js
async function callGAS(action, payload = {}) {
  const savedPin = localStorage.getItem(PIN_STORAGE_KEY) || payload.pin || '';
  const response = await fetch(APP_CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, pin: savedPin, ...payload }),
  });
  return response.json();
}

// Wrapper yang dipakai ticket.js, cpaas.js, cloudx.js
async function callApi(action, payload = {}) {
  const res = await callGAS(action, payload);
  if (res.status === 'error') {
    throw new Error(res.message || 'Terjadi kesalahan pada server GAS.');
  }
  return res;
}

// === UI HELPERS GLOBAL (ALERT & LOADING) ===
function showAlert(message, isError = false) {
  const el = document.getElementById('alertBox');
  if (!el) return;
  el.textContent = message;
  el.className = 'alert ' + (isError ? 'alert-error' : 'alert-success');
  el.style.display = 'block';
}

function hideAlert() {
  const el = document.getElementById('alertBox');
  if (el) el.style.display = 'none';
}

function setLoading(form, isLoading) {
  if (!form) return;
  const btn = form.querySelector('button[type="submit"]');
  if (!btn) return;
  if (isLoading) {
    btn.dataset.origText = btn.textContent;
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.origText || 'Simpan';
    btn.disabled = false;
  }
}

// Render & jalankan PIN Gate otomatis saat halaman dimuat
function initPinGate() {
  if (getSavedPin() && getSavedUser()) return; // Sudah login lengkap

  const gate = document.createElement('div');
  gate.id = 'pin-gate';

  const members = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.TEAM_MEMBERS) || [];
  const memberOptions = `<option value="">-- Pilih Nama Operator --</option>` +
    members.map((m) => `<option value="${m}">${m}</option>`).join('');

  const boxesHTML = Array.from({ length: PIN_LENGTH }, (_, i) =>
    `<input type="tel" inputmode="numeric" maxlength="1" class="pin-box" data-idx="${i}" autocomplete="off" />`
  ).join('');

  gate.innerHTML = `
    <div class="pin-logo-wrap">
      <div class="pin-logo-ring"></div>
      <div class="pin-logo-core">B</div>
    </div>
    <h1 class="pin-title">B2B Surveillance</h1>
    <p class="pin-subtitle">Pilih nama operator & masukkan ${PIN_LENGTH} digit PIN</p>
    <select id="pin-user" class="pin-user-select">${memberOptions}</select>
    <div class="pin-inputs" id="pin-inputs">${boxesHTML}</div>
    <div class="pin-status" id="pin-status"></div>
  `;

  document.body.appendChild(gate);

  const userSelect = gate.querySelector('#pin-user');
  const inputs = Array.from(gate.querySelectorAll('.pin-box'));
  const inputsWrap = gate.querySelector('#pin-inputs');
  const statusEl = gate.querySelector('#pin-status');

  // Kalau user sebelumnya sudah tersimpan, langsung pilih & fokus ke PIN
  if (getSavedUser()) {
    userSelect.value = getSavedUser();
    inputs[0].focus();
  } else {
    userSelect.focus();
  }

  userSelect.addEventListener('change', () => {
    if (userSelect.value) {
      gate.classList.remove('is-error');
      statusEl.textContent = '';
      inputs[0].focus();
    }
  });

  async function verifyEnteredPin() {
    const selectedUser = userSelect.value;
    if (!selectedUser) {
      gate.classList.add('is-error');
      statusEl.textContent = 'Pilih nama operator terlebih dahulu.';
      inputs.forEach((el) => (el.value = ''));
      userSelect.focus();
      return;
    }

    const pin = inputs.map((el) => el.value).join('');
    if (pin.length < PIN_LENGTH) return;

    gate.classList.remove('is-error');
    gate.classList.add('is-loading');
    statusEl.textContent = 'Memverifikasi PIN...';
    userSelect.disabled = true;
    inputs.forEach((el) => (el.disabled = true));

    try {
      const res = await callGAS('verifyPin', { pin });
      if (res.status === 'success') {
        localStorage.setItem(PIN_STORAGE_KEY, pin);
        localStorage.setItem(USER_STORAGE_KEY, selectedUser);
        gate.classList.remove('is-loading');
        gate.classList.add('is-success');
        statusEl.textContent = `Halo, ${selectedUser}`;

        setTimeout(() => {
          gate.classList.add('unlocked');
          setTimeout(() => location.reload(), 460);
        }, 300);
      } else {
        throw new Error(res.message || 'PIN tidak valid');
      }
    } catch (err) {
      gate.classList.remove('is-loading');
      gate.classList.add('is-error');
      inputsWrap.classList.remove('shake');
      void inputsWrap.offsetWidth;
      inputsWrap.classList.add('shake');
      statusEl.textContent = err.message || 'PIN salah, coba lagi.';

      userSelect.disabled = false;
      inputs.forEach((el) => {
        el.disabled = false;
        el.value = '';
      });
      inputs[0].focus();
    }
  }

  inputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      e.target.value = val.slice(0, 1);
      gate.classList.remove('is-error');
      statusEl.textContent = '';

      if (val && idx < PIN_LENGTH - 1) {
        inputs[idx + 1].focus();
      } else if (val && idx === PIN_LENGTH - 1) {
        verifyEnteredPin();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && idx > 0) {
        inputs[idx - 1].focus();
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, PIN_LENGTH);
      pasted.split('').forEach((char, i) => {
        if (inputs[i]) inputs[i].value = char;
      });
      if (pasted.length === PIN_LENGTH) verifyEnteredPin();
      else if (inputs[pasted.length]) inputs[pasted.length].focus();
    });
  });
}

function logoutPin() {
  localStorage.removeItem(PIN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  location.reload();
}

document.addEventListener('DOMContentLoaded', initPinGate);
