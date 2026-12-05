// Ambil PIN yang tersimpan di browser
function getPin() {
  return localStorage.getItem("dashboard_pin") || "";
}

// Fungsi BACA data (GET)
async function getData(menu) {
  const url = `${CONFIG.API_URL}?pin=${encodeURIComponent(getPin())}&menu=${encodeURIComponent(menu)}`;
  const res = await fetch(url);
  return await res.json();
}

// Fungsi SIMPAN data (POST) - pakai text/plain biar bebas CORS
async function postData(menu, action, payloadData) {
  const res = await fetch(CONFIG.API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      pin: getPin(),
      menu: menu,
      action: action,
      data: payloadData
    })
  });
  return await res.json();
}
