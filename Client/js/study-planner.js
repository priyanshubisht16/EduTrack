const sessionsList = document.getElementById("sessionsList");
const addSessionForm = document.getElementById("addSessionForm");
const totalStudyTime = document.getElementById("totalStudyTime");
let sessions = [];

// Default date input to today
document.getElementById("sessionDate").value = new Date().toISOString().split("T")[0];

// --- POMODORO TIMER ---
let timeLeft = 25 * 60;
let timerInterval = null;
const timerDisplay = document.getElementById("timerDisplay");

function updateTimerDisplay() {
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  timerDisplay.textContent = `${mins}:${secs}`;
}

document.getElementById("startTimerBtn").addEventListener("click", () => {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (timeLeft > 0) {
      timeLeft--;
      updateTimerDisplay();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      alert("Focus session complete! Take a 5-minute break.");
    }
  }, 1000);
});

document.getElementById("pauseTimerBtn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
});

document.getElementById("resetTimerBtn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timeLeft = 25 * 60;
  updateTimerDisplay();
});

// --- MYSQL STUDY SESSIONS ---
async function fetchSessions() {
  try {
    const res = await fetch(`${API_URL}/study-sessions/${currentUser.user_id}`);
    sessions = await res.json();
    renderSessions();
  } catch (err) {
    console.error("Error loading study sessions:", err);
  }
}

function renderSessions() {
  const completedMins = sessions
    .filter((s) => s.status === "Completed")
    .reduce((sum, s) => sum + Number(s.duration_mins), 0);
  totalStudyTime.textContent = `${(completedMins / 60).toFixed(1)}h completed`;

  if (sessions.length === 0) {
    sessionsList.innerHTML = `<p style="color: #64748b; padding: 12px 0;">No study sessions scheduled yet.</p>`;
    return;
  }

  sessionsList.innerHTML = "";
  sessions.forEach((s) => {
    const row = document.createElement("div");
    row.className = "task-item";
    row.innerHTML = `
      <div>
        <strong style="${s.status === 'Completed' ? 'text-decoration: line-through; color: #64748b;' : ''}">
          ${s.topic}
        </strong>
        <p style="font-size: 13px; color: #64748b; margin-top: 4px;">
          ${s.subject} • ${s.session_date} • ${s.duration_mins} mins
        </p>
      </div>
      <div class="assign-actions">
        <button class="btn-small ${s.status === 'Completed' ? 'undo-btn' : 'present'}" onclick="toggleSession(${s.id}, '${s.status}')">
          ${s.status === "Completed" ? "Undo" : "Mark Done"}
        </button>
        <button class="delete-btn" onclick="deleteSession(${s.id})">✕</button>
      </div>
    `;
    sessionsList.appendChild(row);
  });
}

window.toggleSession = async function (id, currentStatus) {
  const newStatus = currentStatus === "Completed" ? "Upcoming" : "Completed";
  await fetch(`${API_URL}/study-sessions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: newStatus })
  });
  fetchSessions();
};

window.deleteSession = async function (id) {
  await fetch(`${API_URL}/study-sessions/${id}`, { method: "DELETE" });
  fetchSessions();
};

addSessionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const topic = document.getElementById("sessionTopic").value.trim();
  const subject_name = document.getElementById("sessionSubject").value.trim();
  const session_date = document.getElementById("sessionDate").value;
  const duration_mins = Number(document.getElementById("sessionDuration").value);

  await fetch(`${API_URL}/study-sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: currentUser.user_id, topic, subject_name, session_date, duration_mins })
  });

  addSessionForm.reset();
  document.getElementById("sessionDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("sessionDuration").value = 60;
  fetchSessions();
});

fetchSessions();