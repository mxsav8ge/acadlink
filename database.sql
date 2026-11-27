
-- =====================================================
-- AcadLink - Peer Tutoring Matcher
-- IT304 Activity #3: Database
-- Developer: Mica Joy Labis
-- =====================================================
-- This project automatically imports this file.
-- Do NOT add CREATE DATABASE or USE statements.
-- =====================================================


-- =====================================================
-- TABLE 1: USERS
-- Stores all user accounts and their roles.
-- =====================================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,

    role ENUM('tutee', 'tutor', 'adviser') NOT NULL,

    status ENUM('active', 'deactivated')
        NOT NULL DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 2: TUTOR PROFILES
-- Stores additional tutor information.
-- =====================================================

CREATE TABLE tutor_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    bio TEXT,

    status ENUM('active', 'inactive')
        NOT NULL DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 3: TUTOR SUBJECTS
-- One tutor can teach multiple subjects.
-- =====================================================

CREATE TABLE tutor_subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,

    FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE,

    UNIQUE (tutor_profile_id, subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 4: TUTOR AVAILABILITY
-- Stores the available days and times of tutors.
-- =====================================================

CREATE TABLE tutor_availability (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,

    available_day ENUM(
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
    ) NOT NULL,

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 5: TUTORING REQUESTS
-- A tutee selects a suggested tutor and sends a request.
-- =====================================================

CREATE TABLE tutoring_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,

    tutee_id INT NOT NULL,
    tutor_id INT NOT NULL,

    subject VARCHAR(100) NOT NULL,

    preferred_date DATE NOT NULL,
    preferred_start_time TIME NOT NULL,
    preferred_end_time TIME NOT NULL,

    status ENUM(
        'pending',
        'accepted',
        'declined',
        'cancelled'
    ) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (tutee_id)
        REFERENCES users(id),

    FOREIGN KEY (tutor_id)
        REFERENCES users(id),

    INDEX idx_request_tutee (tutee_id),
    INDEX idx_request_tutor (tutor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 6: SESSIONS
-- Stores confirmed tutoring sessions.
-- =====================================================

CREATE TABLE sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,

    request_id INT NOT NULL UNIQUE,
    tutor_id INT NOT NULL,
    tutee_id INT NOT NULL,

    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    status ENUM(
        'scheduled',
        'completed',
        'cancelled'
    ) NOT NULL DEFAULT 'scheduled',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (request_id)
        REFERENCES tutoring_requests(id),

    FOREIGN KEY (tutor_id)
        REFERENCES users(id),

    FOREIGN KEY (tutee_id)
        REFERENCES users(id),

    INDEX idx_session_tutor_date (tutor_id, session_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- TABLE 7: SESSION FEEDBACK
-- Stores ratings and comments from tutees.
-- =====================================================

CREATE TABLE session_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,

    session_id INT NOT NULL UNIQUE,
    tutee_id INT NOT NULL,

    rating TINYINT NOT NULL,
    comment TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (session_id)
        REFERENCES sessions(id),

    FOREIGN KEY (tutee_id)
        REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =====================================================
-- SAMPLE DATA
-- All demo accounts use the password: password
-- Passwords are stored as bcrypt hashes.
-- =====================================================


-- USERS

INSERT INTO users
(id, full_name, email, password, role, status)
VALUES
(1, 'Alex Tutee',
 'tutee@acadlink.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi.',
 'tutee', 'active'),

(2, 'Jamie Tutor',
 'tutor1@acadlink.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi.',
 'tutor', 'active'),

(3, 'Taylor Tutor',
 'tutor2@acadlink.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi.',
 'tutor', 'active'),

(4, 'Morgan Adviser',
 'adviser@acadlink.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi.',
 'adviser', 'active');


-- TUTOR PROFILES

INSERT INTO tutor_profiles
(id, user_id, bio, status)
VALUES
(1, 2,
 'I can help students with programming and mathematics.',
 'active'),

(2, 3,
 'I specialize in mathematics tutoring.',
 'active');


-- TUTOR SUBJECTS

INSERT INTO tutor_subjects
(tutor_profile_id, subject)
VALUES
(1, 'Programming'),
(1, 'Mathematics'),
(2, 'Mathematics');


-- TUTOR AVAILABILITY

INSERT INTO tutor_availability
(tutor_profile_id, available_day, start_time, end_time)
VALUES
(1, 'Tuesday', '08:00:00', '12:00:00'),
(2, 'Tuesday', '08:00:00', '12:00:00');


-- TUTORING REQUESTS
-- December 1, 2026 is a Tuesday.
--
-- Request 1: Valid booking test.
-- Request 2: Overlapping booking test.
-- Request 3: Existing accepted booking.

INSERT INTO tutoring_requests
(id, tutee_id, tutor_id, subject,
 preferred_date, preferred_start_time,
 preferred_end_time, status)
VALUES
(1, 1, 2, 'Programming',
 '2026-12-01', '10:00:00', '11:00:00', 'pending'),

(2, 1, 2, 'Programming',
 '2026-12-01', '09:30:00', '10:30:00', 'pending'),

(3, 1, 2, 'Programming',
 '2026-12-01', '09:00:00', '10:00:00', 'accepted');


-- SESSIONS
-- Tutor 1 already has a session from 9 AM to 10 AM.
-- This will be used to test double-booking prevention.

INSERT INTO sessions
(id, request_id, tutor_id, tutee_id,
 session_date, start_time, end_time, status)
VALUES
(1, 3, 2, 1,
 '2026-12-01', '09:00:00', '10:00:00', 'scheduled');


-- SESSION FEEDBACK
-- No feedback yet because the sample session is scheduled.


-- =====================================================
-- END OF ACADLINK DATABASE
-- =====================================================
