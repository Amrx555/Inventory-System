// ── DATA ──
let bookings  = JSON.parse(localStorage.getItem("bookings_bookit")) || [];
let editIndex = null;

// ── SERVICE EMOJI MAP ──
const serviceEmoji = {
  "Consultation":      "🩺",
  "Hair Cut":          "✂️",
  "Massage":           "💆",
  "Dental Check":      "🦷",
  "Personal Training": "🏋️",
  "Skin Care":         "✨",
  "Other":             "📋",
};

// ── SAVE ──
function save() {
  localStorage.setItem("bookings_bookit", JSON.stringify(bookings));
}

// ── FORMAT DATE ──
function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday:"short", year:"numeric", month:"short", day:"numeric" });
}

function formatTime(timeStr) {
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour  = h % 12 || 12;
  return `${hour}:${String(m).padStart(2,"0")} ${ampm}`;
}

// ── BOOK / EDIT ──
function book() {
  const name    = document.getElementById("name").value.trim();
  const service = document.getElementById("service").value;
  const date    = document.getElementById("date").value;
  const time    = document.getElementById("time").value;
  const notes   = document.getElementById("notes").value.trim();
  const status  = document.getElementById("status").value;

  if (!name)    { toast("Please enter a full name", "error"); return; }
  if (!service) { toast("Please select a service",  "error"); return; }
  if (!date)    { toast("Please select a date",     "error"); return; }
  if (!time)    { toast("Please select a time",     "error"); return; }

  // Check duplicate (skip self when editing)
  const duplicate = bookings.find((b, i) =>
    b.date === date && b.time === time && i !== editIndex
  );
  if (duplicate) {
    toast(`⚠️ ${formatDate(date)} at ${formatTime(time)} is already booked!`, "warn");
    return;
  }

  if (editIndex !== null) {
    // UPDATE
    bookings[editIndex] = { name, service, date, time, notes, status };
    toast("✏️ Appointment updated!");
    cancelEdit();
  } else {
    // CREATE
    bookings.unshift({ name, service, date, time, notes, status });
    toast(`✅ Appointment booked for ${name}!`);
    clearForm();
  }

  save();
  renderBookings();
  updateStats();
}

// ── DELETE ──
function confirmDelete(index) {
  const b = bookings[index];
  openModal(
    "🗑️",
    "Delete Appointment?",
    `Remove booking for <strong>${b.name}</strong> on ${formatDate(b.date)} at ${formatTime(b.time)}?`,
    () => {
      bookings.splice(index, 1);
      save();
      renderBookings();
      updateStats();
      toast("Appointment deleted", "warn");
      closeModal();
    }
  );
}

// ── CANCEL STATUS ──
function cancelBooking(index) {
  const b = bookings[index];
  if (b.status === "Cancelled") {
    bookings[index].status = "Pending";
    toast("Appointment restored to Pending", "warn");
  } else {
    openModal(
      "❌",
      "Cancel Appointment?",
      `Mark <strong>${b.name}</strong>'s booking as Cancelled?`,
      () => {
        bookings[index].status = "Cancelled";
        save();
        renderBookings();
        updateStats();
        toast("Appointment cancelled", "warn");
        closeModal();
      }
    );
    return;
  }
  save();
  renderBookings();
  updateStats();
}

// ── EDIT ──
function startEdit(index) {
  const b = bookings[index];
  editIndex = index;

  document.getElementById("name").value    = b.name;
  document.getElementById("service").value = b.service;
  document.getElementById("date").value    = b.date;
  document.getElementById("time").value    = b.time;
  document.getElementById("notes").value   = b.notes || "";
  document.getElementById("status").value  = b.status;

  document.getElementById("bookBtnText").textContent = "Save Changes";
  document.getElementById("bookBtn").classList.add("editing");
  document.getElementById("cancelEditBtn").style.display = "block";

  window.scrollTo({ top: 0, behavior: "smooth" });
  toast("✏️ Editing appointment…", "warn");
}

function cancelEdit() {
  editIndex = null;
  clearForm();
  document.getElementById("bookBtnText").textContent = "Book Appointment";
  document.getElementById("bookBtn").classList.remove("editing");
  document.getElementById("cancelEditBtn").style.display = "none";
}

function clearForm() {
  ["name","date","time","notes"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("service").value = "";
  document.getElementById("status").value  = "Pending";
}

// ── RENDER BOOKINGS ──
function renderBookings() {
  const q            = document.getElementById("searchInput").value.toLowerCase().trim();
  const sortBy       = document.getElementById("sortSelect").value;
  const filterStatus = document.getElementById("filterStatus").value;

  let list = bookings.filter((b, i) => {
    b._origIndex = i;
    const matchQ = b.name.toLowerCase().includes(q) || b.service.toLowerCase().includes(q);
    const matchS = filterStatus === "all" || b.status === filterStatus;
    return matchQ && matchS;
  });

  // Re-tag original indexes after filter
  list = bookings
    .map((b, i) => ({ ...b, _origIndex: i }))
    .filter(b => {
      const matchQ = b.name.toLowerCase().includes(q) || b.service.toLowerCase().includes(q);
      const matchS = filterStatus === "all" || b.status === filterStatus;
      return matchQ && matchS;
    });

  if (sortBy === "oldest") list.sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
  if (sortBy === "newest") list.sort((a,b) => (b.date+b.time).localeCompare(a.date+a.time));
  if (sortBy === "name")   list.sort((a,b) => a.name.localeCompare(b.name));
  if (sortBy === "status") list.sort((a,b) => a.status.localeCompare(b.status));

  const el = document.getElementById("list");

  if (!list.length) {
    el.innerHTML = `
      <div class="empty">
        <div class="empty-icon">📭</div>
        <p>${bookings.length ? "No results found." : "No appointments yet. Book your first one!"}</p>
      </div>`;
    return;
  }

  el.innerHTML = list.map((b, i) => `
    <div class="card" style="animation-delay:${i * .04}s">
      <div class="card-avatar">${serviceEmoji[b.service] || "📋"}</div>
      <div class="card-info">
        <div class="card-name">${b.name}</div>
        <div class="card-service">${b.service}</div>
        <div class="card-datetime">📅 ${formatDate(b.date)} &nbsp; 🕐 ${formatTime(b.time)}</div>
        ${b.notes ? `<div class="card-notes">💬 ${b.notes}</div>` : ""}
      </div>
      <div class="card-right">
        <span class="status-badge ${b.status}">${b.status}</span>
        <div class="card-actions">
          <button class="action-btn" onclick="startEdit(${b._origIndex})" title="Edit">✏️</button>
          <button class="action-btn cancel-status" onclick="cancelBooking(${b._origIndex})" title="${b.status==='Cancelled'?'Restore':'Cancel'}">
            ${b.status === "Cancelled" ? "🔄" : "❌"}
          </button>
          <button class="action-btn del" onclick="confirmDelete(${b._origIndex})" title="Delete">🗑</button>
        </div>
      </div>
    </div>`).join("");
}

// ── STATS ──
function updateStats() {
  const total     = bookings.length;
  const confirmed = bookings.filter(b => b.status === "Confirmed").length;
  const pending   = bookings.filter(b => b.status === "Pending").length;

  document.getElementById("statTotal").textContent     = `📅 ${total} Total`;
  document.getElementById("statConfirmed").textContent = `✅ ${confirmed} Confirmed`;
  document.getElementById("statPending").textContent   = `⏳ ${pending} Pending`;
}

// ── MODAL ──
let modalCallback = null;

function openModal(icon, title, msg, onConfirm) {
  document.getElementById("modalIcon").textContent  = icon;
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalMsg").innerHTML     = msg;
  document.getElementById("modalConfirmBtn").onclick = onConfirm;
  document.getElementById("modalOverlay").classList.add("open");
}
function closeModal() {
  document.getElementById("modalOverlay").classList.remove("open");
}

// ── TOAST ──
function toast(msg, type = "") {
  const el = document.createElement("div");
  el.className = "toast" + (type ? " " + type : "");
  el.textContent = msg;
  document.getElementById("toast-container").appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

// ── INIT ──
renderBookings();
updateStats();