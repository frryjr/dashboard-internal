function getSavedPin() {
  return localStorage.getItem("noc_pin") || "";
}

function savePin(pin) {
  localStorage.setItem("noc_pin", pin.trim());
}

async function callApi(action, payload = {}) {
  const pin = getSavedPin();
  if (!pin) throw new Error("Masukkan PIN di pojok kanan atas lalu klik Connect.");

  const res = await fetch(APP_CONFIG.API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ pin, action, payload })
  });

  if (!res.ok) throw new Error("Koneksi ke GAS gagal (" + res.status + ")");
  const json = await res.json();
  if (!json.ok) throw new Error(json.message || "Gagal memproses permintaan.");
  return json;
}

function showAlert(msg, isError) {
  const box = document.getElementById("alertBox");
  if (!box) return;
  box.textContent = msg;
  box.className = "alert " + (isError ? "error" : "success");
}

function hideAlert() {
  const box = document.getElementById("alertBox");
  if (box) box.className = "alert";
}

function setLoading(form, isLoading) {
  const btn = form.querySelector(".btn-submit");
  if (!btn) return;
  if (!btn.dataset.origText) btn.dataset.origText = btn.textContent;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? "Menyimpan..." : btn.dataset.origText;
}
