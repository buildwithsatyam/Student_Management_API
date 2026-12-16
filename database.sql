-- MySQL 8. Run once before starting the application. Existing rows are kept.
CREATE DATABASE IF NOT EXISTS student_api_assignment
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE student_api_assignment;

-- A login account and a student record have different purposes.
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash CHAR(60) NOT NULL,
    role ENUM('student','admin') NOT NULL DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    age TINYINT UNSIGNED NOT NULL,
    marks DECIMAL(5,2) NOT NULL,
    city VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    CONSTRAINT valid_age CHECK (age BETWEEN 1 AND 120),
    CONSTRAINT valid_marks CHECK (marks BETWEEN 0 AND 100),
    INDEX idx_city (city),
    INDEX idx_department (department),
    INDEX idx_age (age),
    INDEX idx_marks (marks)
) ENGINE=InnoDB;

-- To promote an existing account, run this separately with its real email.
-- UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
