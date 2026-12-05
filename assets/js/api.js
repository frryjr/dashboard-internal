function getSavedPin() {
  return localStorage.getItem("noc_pin") || "";
}

function savePin(pin) {
  localStorage.setItem("noc_pin", pin.trim());
}

async function callApi(action, payload = {}) {
  const pin = getSavedPin();
  if (!pin) throw new Error("Masukkan PIN dulu di pojok kanan atas.");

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
