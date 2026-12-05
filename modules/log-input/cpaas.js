/* ==================== QUICK PASTE PARSER ==================== */

function parseQuickPaste_() {
  const raw = document.getElementById('quickPasteInput').value.trim();
  if (!raw) return;

  // 1. Deteksi Waktu Cek dari PERIODE (ambil tanggal/jam akhir)
  const dtMatches = raw.match(/\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}(?::\d{2})?/g);
  if (dtMatches && dtMatches.length > 0) {
    let lastDt = dtMatches[dtMatches.length - 1];
    if (lastDt.length === 16) lastDt += ':00';
    document.getElementById('waktuCek').value = lastDt;
    updateShiftAndPeriodePreview_();
  }

  // 2. Deteksi PIC jika tertulis
  const picMatch = raw.match(/PIC\s*[:\-]\s*([^\n\r]+)/i);
  if (picMatch) {
    document.getElementById('picSelect').value = picMatch[1].trim();
  }

  // 3. Deteksi REMARK / NOTE
  const remarkMatch = raw.match(/(?:REMARK|NOTE)\s*:\s*([^\n\r]+)/i);
  if (remarkMatch) {
    const remarkText = remarkMatch[1].trim();
    document.getElementById('noteInput').value = remarkText;
  }

  // 4. Deteksi apakah teks berisi 24 Hours, 7 Days, atau keduanya
  const has24 = /24\s*(hours?|jam|h)/i.test(raw);
  const has7 = /7\s*(days?|hari|d)/i.test(raw);

  // Regex selalu baca angka SETELAH tanda titik dua (:) agar tidak terkecoh angka "24" atau "7"
  const extractMetrics = (text) => {
    const cleanNum = (m) => m ? m[1].replace(/[.,](?=\d{3}\b)/g, '').replace(/,/g, '') : '';
    const cleanPct = (m) => m ? parseFloat(m[1].replace(',', '.')).toFixed(2) : '';

    const total = text.match(/Total\s*Call\s*Attempts[^\n:]*:\s*([\d.,]+)/i);
    const avg = text.match(/(?:Avg|Average)\s*Success\s*Rate[^\n:]*:\s*([\d.,]+)/i);
    const hrAtt = text.match(/Call\s*Attempts\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^\n:]*:\s*([\d.,]+)/i);
    const hrRate = text.match(/Success\s*Rate\s*(?:an\s*Hour|\/\s*Hour|per\s*Hour)[^\n:]*:\s*([\d.,]+)/i);

    return {
      total: cleanNum(total),
      avg: cleanPct(avg),
      hrAtt: cleanNum(hrAtt),
      hrRate: cleanPct(hrRate)
    };
  };

  let filled24 = false;
  let filled7 = false;

  if (has24 && has7) {
    const idx24 = raw.search(/24\s*(hours?|jam|h)/i);
    const idx7 = raw.search(/7\s*(days?|hari|d)/i);
    const block24 = idx24 < idx7 ? raw.slice(idx24, idx7) : raw.slice(idx24);
    const block7 = idx7 < idx24 ? raw.slice(idx7, idx24) : raw.slice(idx7);

    filled24 = fillFields_('24', extractMetrics(block24));
    filled7 = fillFields_('7', extractMetrics(block7));
    setTargetSheet_('BOTH');
  } else if (has7 && !has24) {
    filled7 = fillFields_('7', extractMetrics(raw));
    setTargetSheet_('7D');
  } else {
    filled24 = fillFields_('24', extractMetrics(raw));
    setTargetSheet_('24H');
  }

  evaluateRates_();

  if (filled24 || filled7) {
    const label = (filled24 && filled7)
      ? 'Terdeteksi: 24H & 7D'
      : (filled24 ? 'Terdeteksi: 24 Hours' : 'Terdeteksi: 7 Days');
    setQpBadge_(label, 'badge-ok');
  } else {
    setQpBadge_('Format belum terbaca — cek manual', 'badge-warn');
  }
}
