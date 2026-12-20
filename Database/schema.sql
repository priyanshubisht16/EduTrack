CREATE DATABASE IF NOT EXISTS edutrack_db;
USE edutrack_db;

-- 1. Users Table
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Subjects Table (linked to Users)
CREATE TABLE subjects (
  subject_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  subject_name VARCHAR(100) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 3. Attendance Table (linked to Subjects)
CREATE TABLE attendance (
  attendance_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  lecture_date DATE NOT NULL,
  status ENUM('Present', 'Absent') NOT NULL,
  FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE
);

-- 4. Assignments Table (linked to Subjects)
CREATE TABLE assignments (
  assignment_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  deadline DATE NOT NULL,
  priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
  status ENUM('Pending', 'Completed') DEFAULT 'Pending',
  FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE
);

USE edutrack_db;
CREATE TABLE IF NOT EXISTS study_sessions (
  session_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  topic VARCHAR(150) NOT NULL,
  subject_name VARCHAR(100) NOT NULL,
  session_date DATE NOT NULL,
  duration_mins INT NOT NULL DEFAULT 60,
  status ENUM('Upcoming', 'Completed') DEFAULT 'Upcoming',
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);