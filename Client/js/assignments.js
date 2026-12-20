const assignmentsList = document.getElementById("assignmentsList");
const addAssignmentForm = document.getElementById("addAssignmentForm");
const filterStatus = document.getElementById("filterStatus");
let assignments = [];

function isOverdue(deadline, status) {
  if (status === "Completed") return false;
  const today = new Date().toISOString().split("T")[0];
  return deadline < today;
}

async function fetchAssignments() {
  try {
    const res = await fetch(`${API_URL}/assignments/${currentUser.user_id}`);
    assignments = await res.json();
    renderAssignments();
  } catch (err) {
    console.error("Error loading assignments:", err);
  }
}

function renderAssignments() {
  const filter = filterStatus.value;
  const filtered = assignments.filter((a) => filter === "All" || a.status === filter);

  if (filtered.length === 0) {
    assignmentsList.innerHTML = `<p style="color: #64748b; padding: 12px 0;">No assignments found.</p>`;
    return;
  }

  assignmentsList.innerHTML = "";

  filtered.forEach((item) => {
    const overdue = isOverdue(item.deadline, item.status);
    const row = document.createElement("div");
    row.className = "task-item";

    row.innerHTML = `
      <div>
        <strong style="${item.status === 'Completed' ? 'text-decoration: line-through; color: #64748b;' : ''}">
          ${item.title}
        </strong>
        <p style="font-size: 13px; color: #64748b; margin-top: 4px;">
          ${item.subject} • Due: ${item.deadline}
          ${overdue ? `<span class="overdue-tag">OVERDUE</span>` : ""}
        </p>
      </div>
      <div class="assign-actions">
        <span class="badge priority-${item.priority.toLowerCase()}">${item.priority}</span>
        <button class="btn-small ${item.status === 'Completed' ? 'undo-btn' : 'present'}" onclick="toggleStatus(${item.id}, '${item.status}')">
          ${item.status === "Completed" ? "Undo" : "Mark Done"}
        </button>
        <button class="delete-btn" onclick="deleteAssignment(${item.id})">✕</button>
      </div>
    `;
    assignmentsList.appendChild(row);
  });
}

window.toggleStatus = async function (id, currentStatus) {
  const newStatus = currentStatus === "Completed" ? "Pending" : "Completed";
  await fetch(`${API_URL}/assignments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: newStatus })
  });
  fetchAssignments();
};

window.deleteAssignment = async function (id) {
  await fetch(`${API_URL}/assignments/${id}`, { method: "DELETE" });
  fetchAssignments();
};

addAssignmentForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("assignTitle").value.trim();
  const subject_name = document.getElementById("assignSubject").value.trim();
  const deadline = document.getElementById("assignDeadline").value;
  const priority = document.getElementById("assignPriority").value;

  await fetch(`${API_URL}/assignments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: currentUser.user_id, subject_name, title, deadline, priority })
  });

  addAssignmentForm.reset();
  fetchAssignments();
});

filterStatus.addEventListener("change", renderAssignments);

fetchAssignments();