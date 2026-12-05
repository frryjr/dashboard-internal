// === KONFIGURASI PIN GATE ===
const PIN_LENGTH = 4; // Sesuai SECRET_PIN '1234' di Config.gs
const PIN_STORAGE_KEY = 'noc_dashboard_pin';

function getSavedPin() {
  return localStorage.getItem(PIN_STORAGE_KEY) || '';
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

// Render & jalankan PIN Gate otomatis saat halaman dimuat
function initPinGate() {
  if (localStorage.getItem(PIN_STORAGE_KEY)) return; // Sudah login

  const gate = document.createElement('div');
  gate.id = 'pin-gate';

  const boxesHTML = Array.from({ length: PIN_LENGTH }, (_, i) =>
    `<input type="tel" inputmode="numeric" maxlength="1" class="pin-box" data-idx="${i}" autocomplete="off" />`
  ).join('');

  gate.innerHTML = `
    <div class="pin-logo-wrap">
      <div class="pin-logo-ring"></div>
      <div class="pin-logo-core">B</div>
    </div>
    <h1 class="pin-title">NOC Dashboard</h1>
    <p class="pin-subtitle">Masukkan ${PIN_LENGTH} digit PIN untuk melanjutkan</p>
    <div class="pin-inputs" id="pin-inputs">${boxesHTML}</div>
    <div class="pin-status" id="pin-status"></div>
  `;

  document.body.appendChild(gate);

  const inputs = Array.from(gate.querySelectorAll('.pin-box'));
  const inputsWrap = gate.querySelector('#pin-inputs');
  const statusEl = gate.querySelector('#pin-status');

  inputs[0].focus();

  async function verifyEnteredPin() {
    const pin = inputs.map((el) => el.value).join('');
    if (pin.length < PIN_LENGTH) return;

    gate.classList.remove('is-error');
    gate.classList.add('is-loading');
    statusEl.textContent = 'Memverifikasi PIN...';
    inputs.forEach((el) => (el.disabled = true));

    try {
      const res = await callGAS('verifyPin', { pin });
      if (res.status === 'success') {
        localStorage.setItem(PIN_STORAGE_KEY, pin);
        gate.classList.remove('is-loading');
        gate.classList.add('is-success');
        statusEl.textContent = 'Akses diterima';

        setTimeout(() => {
          gate.classList.add('unlocked');
          setTimeout(() => gate.remove(), 460);
        }, 300);
      } else {
        throw new Error(res.message || 'PIN tidak valid');
      }
    } catch (err) {
      gate.classList.remove('is-loading');
      gate.classList.add('is-error');
      inputsWrap.classList.remove('shake');
      void inputsWrap.offsetWidth; // reset animasi
      inputsWrap.classList.add('shake');
      statusEl.textContent = err.message || 'PIN salah, coba lagi.';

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

    // Support paste langsung semua digit PIN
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

// Opsional: pasang di tombol Logout pada sidebar.js
function logoutPin() {
  localStorage.removeItem(PIN_STORAGE_KEY);
  location.reload();
}

document.addEventListener('DOMContentLoaded', initPinGate);
