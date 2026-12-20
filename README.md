# EduTrack — Student Productivity & Academic Manager

A full-stack web application designed to help college students track attendance, predict 75% attendance eligibility, and manage assignment deadlines.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MySQL (via XAMPP)

## Features (Level 1)
- **User Authentication:** Login & auto-registration backed by MySQL.
- **Dashboard:** Live summary of overall attendance percentage, pending assignments, and completed tasks.
- **Attendance Tracker:** Subject-wise attendance logging with an automatic 75% safe/alert predictor.
- **Assignment Manager:** Add, filter, complete, and delete assignments with priority tags and automatic overdue detection.

## Setup Instructions
1. Import `Database/schema.sql` into MySQL (phpMyAdmin or MySQL Workbench).
2. Configure `server/.env` with your MySQL credentials (`PORT`, `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Run the backend:
   ```bash
   cd server
   npm install
   node index.js