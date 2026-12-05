renderLayout("Log Input — Laporan CPaaS", "cpaas", loadCpaasMembers);

window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("c_date").valueAsDate = new Date();
  if (getSavedPin()) loadCpaasMembers();
  else showAlert("Masukkan PIN di pojok kanan atas lalu klik Connect.", true);
});

async function loadCpaasMembers() {
  try {
    const res = await callApi("getInitialData");
    document.getElementById("c_pic").innerHTML = res.members
      .map(m => `<option value="${m}">${m}</option>`).join("");
    showAlert("Terhubung! Siap kirim laporan CPaaS.", false);
  } catch (err) {
    showAlert(err.message, true);
  }
}

async function handleCpaas(e) {
  e.preventDefault();
  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("submitCpaas", {
      reportType: document.getElementById("c_type").value,
      date: document.getElementById("c_date").value,
      shift: document.getElementById("c_shift").value,
      periode: document.getElementById("c_periode").value,
      totalAttempts: document.getElementById("c_total").value,
      avgSuccessRate: document.getElementById("c_avg").value,
      hourlyAttempts: document.getElementById("c_hourly").value,
      hourlySuccessRate: document.getElementById("c_hourly_rate").value,
      pic: document.getElementById("c_pic").value,
      note: document.getElementById("c_note").value
    });
    showAlert(res.message, false);
    form.reset();
    document.getElementById("c_date").valueAsDate = new Date();
  } catch (err) {
    showAlert(err.message, true);
  }
  setLoading(form, false);
}
