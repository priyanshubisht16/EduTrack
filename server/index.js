const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../Client")));

// Connect to MySQL (XAMPP)
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
  } else {
    console.log("Connected to MySQL database: edutrack_db");
  }
});

// Test route
app.get("/", (req, res) => {
  res.send("EduTrack Backend is running!");
});

// ==========================================
// 1. LOGIN / AUTO-REGISTER USER
// ==========================================
app.post("/api/login", async (req, res) => {
  const { name, email, password } = req.body;
  if (!email) return res.status(400).json({ error: "Email is required" });

  const plainPassword = password || "demo123";

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    // Existing user -> verify password
    if (results.length > 0) {
      const user = results[0];
      const isHashed = user.password_hash && user.password_hash.startsWith("$2");
      const isMatch = isHashed
        ? await bcrypt.compare(plainPassword, user.password_hash)
        : plainPassword === user.password_hash;

      if (!isMatch) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Auto-upgrade old plain-text passwords to hashed ones
      if (!isHashed) {
        const newHash = await bcrypt.hash(plainPassword, 10);
        db.query("UPDATE users SET password_hash = ? WHERE user_id = ?", [newHash, user.user_id]);
      }

      return res.json({ user_id: user.user_id, name: user.name, email: user.email });
    }

    // New user -> hash password and insert into MySQL
    try {
      const hashedPassword = await bcrypt.hash(plainPassword, 10);
      const insertSql = "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)";
      db.query(insertSql, [name || "Student", email, hashedPassword], (insertErr, result) => {
        if (insertErr) return res.status(500).json({ error: insertErr.message });
        res.json({ user_id: result.insertId, name: name || "Student", email });
      });
    } catch (hashErr) {
      res.status(500).json({ error: "Error securing password" });
    }

    // New user -> insert into MySQL
    const insertSql = "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)";
    db.query(insertSql, [name || "Student", email, password || "demo123"], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ user_id: result.insertId, name: name || "Student", email });
    });
  });
});

// ==========================================
// 2. SUBJECTS & ATTENDANCE ROUTES
// ==========================================

// Get all subjects for a user with attended/total counts
app.get("/api/subjects/:userId", (req, res) => {
  const sql = `
    SELECT 
      s.subject_id AS id,
      s.subject_name AS name,
      COUNT(a.attendance_id) AS total,
      SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS attended
    FROM subjects s
    LEFT JOIN attendance a ON s.subject_id = a.subject_id
    WHERE s.user_id = ?
    GROUP BY s.subject_id, s.subject_name
  `;
  db.query(sql, [req.params.userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    const formatted = results.map((r) => ({
      id: r.id,
      name: r.name,
      total: Number(r.total) || 0,
      attended: Number(r.attended) || 0
    }));
    res.json(formatted);
  });
});

// Add a new subject
app.post("/api/subjects", (req, res) => {
  const { user_id, subject_name } = req.body;
  db.query(
    "INSERT INTO subjects (user_id, subject_name) VALUES (?, ?)",
    [user_id, subject_name],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: result.insertId, name: subject_name, attended: 0, total: 0 });
    }
  );
});

// Delete a subject
app.delete("/api/subjects/:subjectId", (req, res) => {
  db.query("DELETE FROM subjects WHERE subject_id = ?", [req.params.subjectId], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Subject deleted" });
  });
});

// Mark attendance (Present or Absent)
app.post("/api/attendance", (req, res) => {
  const { subject_id, status } = req.body;
  const today = new Date().toISOString().split("T")[0];
  db.query(
    "INSERT INTO attendance (subject_id, lecture_date, status) VALUES (?, ?, ?)",
    [subject_id, today, status],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Attendance recorded" });
    }
  );
});

// ==========================================
// 3. ASSIGNMENTS ROUTES
// ==========================================

// Get all assignments for a user
app.get("/api/assignments/:userId", (req, res) => {
  const sql = `
    SELECT 
      a.assignment_id AS id,
      a.title,
      s.subject_name AS subject,
      DATE_FORMAT(a.deadline, '%Y-%m-%d') AS deadline,
      a.priority,
      a.status
    FROM assignments a
    JOIN subjects s ON a.subject_id = s.subject_id
    WHERE s.user_id = ?
    ORDER BY a.deadline ASC
  `;
  db.query(sql, [req.params.userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add a new assignment (auto-creates subject if it doesn't exist yet)
app.post("/api/assignments", (req, res) => {
  const { user_id, subject_name, title, deadline, priority } = req.body;

  db.query(
    "SELECT subject_id FROM subjects WHERE user_id = ? AND subject_name = ?",
    [user_id, subject_name],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });

      const insertAssignment = (subjectId) => {
        db.query(
          "INSERT INTO assignments (subject_id, title, deadline, priority, status) VALUES (?, ?, ?, ?, 'Pending')",
          [subjectId, title, deadline, priority || "Medium"],
          (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: result.insertId, title, subject: subject_name, deadline, priority, status: "Pending" });
          }
        );
      };

      if (results.length > 0) {
        insertAssignment(results[0].subject_id);
      } else {
        db.query(
          "INSERT INTO subjects (user_id, subject_name) VALUES (?, ?)",
          [user_id, subject_name],
          (err, subResult) => {
            if (err) return res.status(500).json({ error: err.message });
            insertAssignment(subResult.insertId);
          }
        );
      }
    }
  );
});

// Toggle assignment status (Pending <-> Completed)
app.patch("/api/assignments/:assignmentId", (req, res) => {
  const { status } = req.body;
  db.query(
    "UPDATE assignments SET status = ? WHERE assignment_id = ?",
    [status, req.params.assignmentId],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Status updated" });
    }
  );
});

// Delete an assignment
app.delete("/api/assignments/:assignmentId", (req, res) => {
  db.query("DELETE FROM assignments WHERE assignment_id = ?", [req.params.assignmentId], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Assignment deleted" });
  });
});

// ==========================================
// 4. STUDY PLANNER ROUTES (LEVEL 2)
// ==========================================

// Get all study sessions for a user
app.get("/api/study-sessions/:userId", (req, res) => {
  const sql = `
    SELECT 
      session_id AS id,
      topic,
      subject_name AS subject,
      DATE_FORMAT(session_date, '%Y-%m-%d') AS session_date,
      duration_mins,
      status
    FROM study_sessions
    WHERE user_id = ?
    ORDER BY session_date ASC, session_id DESC
  `;
  db.query(sql, [req.params.userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add a new study session
app.post("/api/study-sessions", (req, res) => {
  const { user_id, topic, subject_name, session_date, duration_mins } = req.body;
  const sql = `
    INSERT INTO study_sessions (user_id, topic, subject_name, session_date, duration_mins, status)
    VALUES (?, ?, ?, ?, ?, 'Upcoming')
  `;
  db.query(sql, [user_id, topic, subject_name, session_date, duration_mins || 60], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({
      id: result.insertId,
      topic,
      subject: subject_name,
      session_date,
      duration_mins: duration_mins || 60,
      status: "Upcoming"
    });
  });
});

// Toggle session status (Upcoming <-> Completed)
app.patch("/api/study-sessions/:sessionId", (req, res) => {
  const { status } = req.body;
  db.query(
    "UPDATE study_sessions SET status = ? WHERE session_id = ?",
    [status, req.params.sessionId],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Study session updated" });
    }
  );
});

// Delete a study session
app.delete("/api/study-sessions/:sessionId", (req, res) => {
  db.query("DELETE FROM study_sessions WHERE session_id = ?", [req.params.sessionId], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Study session deleted" });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});