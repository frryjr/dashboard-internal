<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ticket CTS/IPDM — NOC Dashboard</title>
  <link rel="stylesheet" href="../../assets/css/style.css" />
</head>
<body>
  <main class="main">
    <div class="content">
      <div id="alertBox" class="alert"></div>

      <div class="sub-toggle">
        <button class="sub-btn active" id="btnModeNew" onclick="setTicketMode('new')">+ Buat Tiket Baru</button>
        <button class="sub-btn" id="btnModeUpdate" onclick="setTicketMode('update')">Update / Close Tiket</button>
      </div>

      <div class="paste-box">
        <label>
          <span>⚡ Quick Paste Broadcast (Otomatis Isi Form)</span>
          <button type="button" class="btn-clear-paste" onclick="clearPaste()">Bersihkan</button>
        </label>
        <textarea id="quickPaste" oninput="parseBroadcast(this.value)" placeholder="Tempel teks broadcast di sini (Ticket ID : ... Service Impact : ...). Form otomatis terisi!"></textarea>
      </div>

      <!-- Form Tiket Baru -->
      <form id="formNewTicket" onsubmit="handleNewTicket(event)">
        <div class="row-2">
          <div class="form-group"><label>Ticket Number *</label><input type="text" id="t_number" required placeholder="SM-20261202-00000585"></div>
          <div class="form-group">
            <label>Severity *</label>
            <select id="t_severity" required>
              <option value="MINOR">MINOR</option>
              <option value="MAJOR">MAJOR</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
        </div>
        <div class="form-group"><label>Service Impact *</label><textarea id="t_impact" required placeholder="Otomatis terisi dari Service Impact + KPI Impact + APN"></textarea></div>
        <div class="row-2">
          <div class="form-group"><label>Ticket Type</label><input type="text" id="t_type" placeholder="Alarm/Event atau Request"></div>
          <div class="form-group"><label>Service Type</label><input type="text" id="t_service" placeholder="APN / SVC"></div>
        </div>
        <div class="row-2">
          <div class="form-group"><label>Start Time</label><input type="datetime-local" id="t_start"></div>
          <div class="form-group"><label>NE</label><input type="text" id="t_ne" placeholder="Nama NE / Node"></div>
        </div>
        <div class="row-2">
          <div class="form-group"><label>Region</label><input type="text" id="t_region" placeholder="REGIONAL 3"></div>
          <div class="form-group">
            <label>Shift *</label>
            <select id="t_shift" required>
              <option value="1">Shift 1</option>
              <option value="2">Shift 2</option>
              <option value="3">Shift 3</option>
            </select>
          </div>
        </div>
        <div class="row-2">
          <div class="form-group"><label>L1 Open (PIC) *</label><select id="t_l1open" class="member-select" required></select></div>
          <div class="form-group"><label>Assignee</label><select id="t_assignee" class="member-select-opt"></select></div>
        </div>
        <div class="form-group"><label>Problem / Suspect / Rootcause</label><textarea id="t_problem"></textarea></div>
        <div class="form-group"><label>Remark / Update</label><input type="text" id="t_remark"></div>
        <button type="submit" class="btn-submit">Simpan Tiket Baru</button>
      </form>

      <!-- Form Update Tiket -->
      <form id="formUpdateTicket" style="display:none;" onsubmit="handleUpdateTicket(event)">
        <div class="form-group">
          <label>Pilih Tiket Open *</label>
          <select id="u_select" onchange="fillTicketDetail()" required>
            <option value="">-- Memuat daftar tiket Open... --</option>
          </select>
        </div>
        <div class="form-group"><label>Service Impact</label><input type="text" id="u_impact"></div>
        <div class="row-2">
          <div class="form-group">
            <label>Status *</label>
            <select id="u_status" required>
              <option value="Open">Open</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
          <div class="form-group"><label>End Time (Jika Resolved/Closed)</label><input type="datetime-local" id="u_endtime"></div>
        </div>
        <div class="row-2">
          <div class="form-group"><label>L2 Open</label><select id="u_l2open" class="member-select-opt"></select></div>
          <div class="form-group"><label>L2 Closed</label><select id="u_l2closed" class="member-select-opt"></select></div>
        </div>
        <div class="form-group"><label>L1 Closed</label><select id="u_l1closed" class="member-select-opt"></select></div>
        <div class="form-group"><label>Problem / Suspect / Rootcause</label><textarea id="u_problem"></textarea></div>
        <div class="form-group"><label>Action</label><textarea id="u_action"></textarea></div>
        <div class="form-group"><label>Remark / Update</label><input type="text" id="u_remark"></div>
        <button type="submit" class="btn-submit">Update Tiket</button>
      </form>
    </div>
  </main>

  <script src="../../assets/js/config.js"></script>
  <script src="../../assets/js/api.js"></script>
  <script src="../../assets/js/sidebar.js"></script>
  <script src="../../modules/log-input/ticket.js"></script>
</body>
</html>
