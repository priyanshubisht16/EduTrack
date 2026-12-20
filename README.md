# EduTrack – Student Productivity & Academic Manager

A full-stack web application designed to help college students track attendance, manage assignments, plan study sessions with a built-in Pomodoro timer, and visualize academic progress with live analytics.

## Features
* **Secure Authentication:** User login and auto-registration with `bcryptjs` password hashing.
* **Live Dashboard:** Real-time overview of overall attendance, pending assignments, completed study hours, and today's study schedule pulled directly from MySQL.
* **Attendance Tracker:** Subject-wise attendance logging with automatic percentage calculation and a 75% threshold status indicator.
* **Assignment Manager:** Add, track, complete, and manage pending or completed academic deadlines.
* **Study Planner & Pomodoro Timer:** Schedule study sessions by subject/topic, track completion, and use an interactive 25-minute Pomodoro timer.
* **Academic Analytics:** Interactive Chart.js visualizations for subject-wise attendance, assignment completion status, and study hours by subject.

## Tech Stack
* **Frontend:** HTML5, CSS3, Vanilla JavaScript, Chart.js
* **Backend:** Node.js, Express.js, bcryptjs, CORS, dotenv
* **Database:** MySQL (via XAMPP / phpMyAdmin)

## Project Structure
```text
EduTrack/
├── Client/                 # Frontend pages, stylesheets, and JS logic
│   ├── css/style.css
│   ├── js/                 # app.js, attendance.js, assignments.js, study-planner.js, analytics.js
│   ├── index.html          # Login page
│   ├── dashboard.html      # Main overview
│   ├── attendance.html     # Attendance tracker
│   ├── assignments.html    # Assignments manager
│   ├── study-planner.html  # Study planner & Pomodoro timer
│   └── analytics.html      # Chart.js analytics
├── Database/
│   └── schema.sql          # MySQL schema (users, subjects, attendance, assignments, study_sessions)
└── server/
    ├── index.js            # Express REST API server
    ├── package.json        # Backend dependencies
    └── .env                # Local DB credentials (ignored by Git)