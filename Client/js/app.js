const API_URL = window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
    ? "http://localhost:5000/api"
    : "/api";

// --- LOGIN PAGE ---
const loginForm = document.getElementById("loginForm");
const demoLoginBtn = document.getElementById("demoLoginBtn");

async function loginUser(name, email, password) {
  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const user = await res.json();
    if (!res.ok) throw new Error(user.error || "Login failed");

    localStorage.setItem("edutrack_user", JSON.stringify(user));
    window.location.href = "dashboard.html";
  } catch (err) {
    alert("Could not connect to server. Make sure 'node index.js' is running!\n\n" + err.message);
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("studentName").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    loginUser(name, email, password);
  });
}

if (demoLoginBtn) {
  demoLoginBtn.addEventListener("click", () => {
    loginUser("Rahul Sharma", "rahul@college.edu", "demo123");
  });
}

// --- AUTH GUARD & LOGOUT (for Dashboard, Attendance, Assignments) ---
const logoutBtn = document.getElementById("logoutBtn");
const currentUser = JSON.parse(localStorage.getItem("edutrack_user"));

if (!loginForm && (!currentUser || !currentUser.user_id)) {
  window.location.href = "index.html";
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("edutrack_user");
    window.location.href = "index.html";
  });
}

// --- DASHBOARD LIVE STATS FROM MYSQL ---
const welcomeText = document.getElementById("welcomeText");
const statAttendance = document.getElementById("statAttendance");
const statPending = document.getElementById("statPending");
const statCompleted = document.getElementById("statCompleted");

if (welcomeText && currentUser) {
  welcomeText.textContent = `Welcome back, ${currentUser.name}!`;
  loadDashboardStats();
}

async function loadDashboardStats() {
  try {
    const [subRes, assignRes] = await Promise.all([
      fetch(`${API_URL}/subjects/${currentUser.user_id}`),
      fetch(`${API_URL}/assignments/${currentUser.user_id}`)
    ]);

    const subjects = await subRes.json();
    const assignments = await assignRes.json();

    // Overall Attendance
    const totalAttended = subjects.reduce((sum, s) => sum + s.attended, 0);
    const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
    const overall = totalClasses === 0 ? 0 : Math.round((totalAttended / totalClasses) * 100);
    statAttendance.textContent = `${overall}%`;

    // Assignments Counts
    const pendingCount = assignments.filter((a) => a.status === "Pending").length;
    const completedCount = assignments.filter((a) => a.status === "Completed").length;
    statPending.textContent = pendingCount;
    statCompleted.textContent = completedCount;
  } catch (err) {
    console.error("Failed to load dashboard stats:", err);
  }
}