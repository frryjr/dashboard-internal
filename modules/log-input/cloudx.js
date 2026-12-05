renderLayout("Log Input — CloudX Grafana", "cloudx");

async function handleCloudX(e) {
  e.preventDefault();
  const raw = document.getElementById("cloudxPaste").value.trim();
  if (!raw) return showAlert("Tempel data CloudX dulu!", true);

  const lines = raw.split(/\r?\n/).filter(l => l.trim() !== "");
  const delim = lines[0].includes("\t") ? "\t" : (lines[0].includes(";") ? ";" : ",");
  const rows = lines.map(l => l.split(delim).map(c => c.trim()));

  const form = e.target;
  setLoading(form, true);
  try {
    const res = await callApi("submitCloudX", { rows });
    showAlert(res.message, false);
    document.getElementById("cloudxPaste").value = "";
  } catch (err) {
    showAlert(err.message, true);
  }
  setLoading(form, false);
}
