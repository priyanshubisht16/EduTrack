async function loadAnalytics() {
  try {
    const [subRes, assignRes, sessionRes] = await Promise.all([
      fetch(`${API_URL}/subjects/${currentUser.user_id}`),
      fetch(`${API_URL}/assignments/${currentUser.user_id}`),
      fetch(`${API_URL}/study-sessions/${currentUser.user_id}`)
    ]);

    const subjects = await subRes.json();
    const assignments = await assignRes.json();
    const sessions = await sessionRes.json();

    // 1. Summary Cards
    const totalAttended = subjects.reduce((sum, s) => sum + s.attended, 0);
    const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
    const overallAtt = totalClasses === 0 ? 0 : Math.round((totalAttended / totalClasses) * 100);
    document.getElementById("anaAttendance").textContent = `${overallAtt}%`;

    const completedAssign = assignments.filter((a) => a.status === "Completed").length;
    const completionRate = assignments.length === 0 ? 0 : Math.round((completedAssign / assignments.length) * 100);
    document.getElementById("anaCompletion").textContent = `${completionRate}%`;

    const completedMins = sessions
      .filter((s) => s.status === "Completed")
      .reduce((sum, s) => sum + Number(s.duration_mins), 0);
    document.getElementById("anaStudyHours").textContent = `${(completedMins / 60).toFixed(1)}h`;

    // 2. Attendance Bar Chart
    const subLabels = subjects.map((s) => s.name);
    const subPercentages = subjects.map((s) => (s.total === 0 ? 0 : Math.round((s.attended / s.total) * 100)));
    const barColors = subPercentages.map((p) => (p >= 75 ? "#16a34a" : "#dc2626"));

    new Chart(document.getElementById("attendanceChart"), {
      type: "bar",
      data: {
        labels: subLabels.length ? subLabels : ["No Subjects"],
        datasets: [{
          label: "Attendance %",
          data: subPercentages.length ? subPercentages : [0],
          backgroundColor: barColors.length ? barColors : ["#cbd5e1"],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });

    // 3. Assignments Doughnut Chart
    const pendingAssign = assignments.filter((a) => a.status === "Pending").length;
    new Chart(document.getElementById("assignmentsChart"), {
      type: "doughnut",
      data: {
        labels: ["Completed", "Pending"],
        datasets: [{
          data: assignments.length ? [completedAssign, pendingAssign] : [0, 1],
          backgroundColor: assignments.length ? ["#16a34a", "#f59e0b"] : ["#cbd5e1", "#e2e8f0"]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });

    // 4. Study Hours by Subject Bar Chart
    const studyBySubject = {};
    sessions
      .filter((s) => s.status === "Completed")
      .forEach((s) => {
        studyBySubject[s.subject] = (studyBySubject[s.subject] || 0) + Number(s.duration_mins) / 60;
      });

    const studyLabels = Object.keys(studyBySubject);
    const studyHours = Object.values(studyBySubject).map((h) => Number(h.toFixed(2)));

    new Chart(document.getElementById("studyChart"), {
      type: "bar",
      data: {
        labels: studyLabels.length ? studyLabels : ["No Completed Sessions"],
        datasets: [{
          label: "Hours Studied",
          data: studyHours.length ? studyHours : [0],
          backgroundColor: "#2563eb",
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } },
        plugins: { legend: { display: false } }
      }
    });
  } catch (err) {
    console.error("Error loading analytics:", err);
  }
}

loadAnalytics();