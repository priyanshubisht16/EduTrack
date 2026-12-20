const subjectsList = document.getElementById("subjectsList");
const addSubjectForm = document.getElementById("addSubjectForm");
let subjects = [];

function getPrediction(attended, total) {
  if (total === 0) return { text: "No classes yet", isSafe: true };
  const percent = (attended / total) * 100;

  if (percent >= 75) {
    const canMiss = Math.floor((attended - 0.75 * total) / 0.75);
    return {
      text: canMiss > 0 ? `Safe: You can miss ${canMiss} class(es)` : "On track: Don't miss the next class",
      isSafe: true
    };
  } else {
    const mustAttend = Math.ceil((0.75 * total - attended) / 0.25);
    return {
      text: `Alert: Attend next ${mustAttend} class(es) for 75%`,
      isSafe: false
    };
  }
}

async function fetchSubjects() {
  try {
    const res = await fetch(`${API_URL}/subjects/${currentUser.user_id}`);
    subjects = await res.json();
    renderSubjects();
  } catch (err) {
    console.error("Error loading subjects:", err);
  }
}

function renderSubjects() {
  subjectsList.innerHTML = "";

  if (subjects.length === 0) {
    subjectsList.innerHTML = `<p style="color: #64748b;">No subjects added yet. Add your first subject above!</p>`;
    return;
  }

  subjects.forEach((sub) => {
    const percent = sub.total === 0 ? 0 : Math.round((sub.attended / sub.total) * 100);
    const prediction = getPrediction(sub.attended, sub.total);

    const card = document.createElement("div");
    card.className = "stat-card subject-card";
    card.innerHTML = `
      <div class="subject-header">
        <strong>${sub.name}</strong>
        <button class="delete-btn" onclick="deleteSubject(${sub.id})">✕</button>
      </div>
      <h3 style="color: ${percent >= 75 ? '#16a34a' : '#dc2626'}">${percent}%</h3>
      <p class="sub-meta">Attended: ${sub.attended} / ${sub.total}</p>
      <p class="predictor ${prediction.isSafe ? 'safe' : 'danger'}">${prediction.text}</p>
      <div class="action-row">
        <button class="btn-small present" onclick="markAttendance(${sub.id}, 'Present')">+ Present</button>
        <button class="btn-small absent" onclick="markAttendance(${sub.id}, 'Absent')">+ Absent</button>
      </div>
    `;
    subjectsList.appendChild(card);
  });
}

window.markAttendance = async function (subjectId, status) {
  await fetch(`${API_URL}/attendance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subject_id: subjectId, status })
  });
  fetchSubjects();
};

window.deleteSubject = async function (subjectId) {
  await fetch(`${API_URL}/subjects/${subjectId}`, { method: "DELETE" });
  fetchSubjects();
};

addSubjectForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("subjectName");
  const subject_name = input.value.trim();
  if (!subject_name) return;

  await fetch(`${API_URL}/subjects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: currentUser.user_id, subject_name })
  });
  input.value = "";
  fetchSubjects();
});

fetchSubjects();