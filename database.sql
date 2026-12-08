-- AcadLink schema and synthetic sample data.
-- Safe to import repeatedly: tables are guarded and seed rows use INSERT IGNORE.

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('tutee','tutor','adviser') NOT NULL,
  `status` enum('active','deactivated') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `user_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `idx_user_tokens_user_id` (`user_id`),
  CONSTRAINT `fk_user_tokens_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tutor_profiles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `bio` text DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `tutor_profiles_ibfk_1`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tutoring_requests` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tutee_id` int(11) NOT NULL,
  `tutor_id` int(11) NOT NULL,
  `subject` varchar(100) NOT NULL,
  `preferred_date` date NOT NULL,
  `preferred_start_time` time NOT NULL,
  `preferred_end_time` time NOT NULL,
  `status` enum('pending','accepted','declined','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_request_tutee` (`tutee_id`),
  KEY `idx_request_tutor` (`tutor_id`),
  CONSTRAINT `tutoring_requests_ibfk_1`
    FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`),
  CONSTRAINT `tutoring_requests_ibfk_2`
    FOREIGN KEY (`tutor_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tutor_subjects` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tutor_profile_id` int(11) NOT NULL,
  `subject` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tutor_profile_id` (`tutor_profile_id`,`subject`),
  CONSTRAINT `tutor_subjects_ibfk_1`
    FOREIGN KEY (`tutor_profile_id`) REFERENCES `tutor_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tutor_availability` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tutor_profile_id` int(11) NOT NULL,
  `available_day` enum('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tutor_profile_id` (`tutor_profile_id`),
  CONSTRAINT `tutor_availability_ibfk_1`
    FOREIGN KEY (`tutor_profile_id`) REFERENCES `tutor_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `request_id` int(11) NOT NULL,
  `tutor_id` int(11) NOT NULL,
  `tutee_id` int(11) NOT NULL,
  `session_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `status` enum('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `request_id` (`request_id`),
  KEY `tutee_id` (`tutee_id`),
  KEY `idx_session_tutor_date` (`tutor_id`,`session_date`),
  CONSTRAINT `sessions_ibfk_1`
    FOREIGN KEY (`request_id`) REFERENCES `tutoring_requests` (`id`),
  CONSTRAINT `sessions_ibfk_2`
    FOREIGN KEY (`tutor_id`) REFERENCES `users` (`id`),
  CONSTRAINT `sessions_ibfk_3`
    FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `session_feedback` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `session_id` int(11) NOT NULL,
  `tutee_id` int(11) NOT NULL,
  `rating` tinyint(4) NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_id` (`session_id`),
  KEY `tutee_id` (`tutee_id`),
  CONSTRAINT `session_feedback_ibfk_1`
    FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`),
  CONSTRAINT `session_feedback_ibfk_2`
    FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `password_recoveries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `answer_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `otp_hash` varchar(255) DEFAULT NULL,
  `otp_expires_at` datetime DEFAULT NULL,
  `otp_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `otp_verified_at` datetime DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_recovery` (`user_id`),
  UNIQUE KEY `unique_recovery_token_hash` (`token_hash`),
  CONSTRAINT `fk_password_recoveries_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_reset` (`user_id`),
  UNIQUE KEY `unique_token_hash` (`token_hash`),
  CONSTRAINT `fk_password_resets_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `security_questions` (
  `user_id` int(11) NOT NULL,
  `question` varchar(255) NOT NULL,
  `answer_hash` varchar(255) NOT NULL,
  `failed_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` datetime DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_security_questions_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `notes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(200) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

START TRANSACTION;

INSERT IGNORE INTO `users` (`id`, `full_name`, `email`, `password`, `role`, `status`, `created_at`) VALUES
(1, 'Alex Tutee', 'tutee@acadlink.com', '$2y$10$s/AKAvMWTzQIqhs5HDzFxOaWKYRe.xMSFi.RvSfqExwesJJKm4Rc2', 'tutee', 'active', '2026-11-24 08:58:19'),
(2, 'Jamie Tutor', 'tutor1@acadlink.com', '$2y$10$tnUONjSPjHh0VjfXCSJvKOc27Bny5SlHrzJBHPhRu3n5vRWRl14au', 'tutor', 'active', '2026-11-24 08:58:19'),
(3, 'Taylor Tutor', 'tutor2@acadlink.com', '$2y$10$GRGshKTLdZLocU3LqxkrAuFeTt4ZWsVRuBstBIxRFkOGA.6d5T0ce', 'tutor', 'active', '2026-11-24 08:58:19'),
(4, 'Morgan Adviser', 'adviser@acadlink.com', '$2y$10$fmoFHx4frCLX5LZN3XIMPemlqOz6j1pHVzENVHYvER7/AbCJyjKSi', 'adviser', 'active', '2026-11-24 08:58:19'),
(5, 'Test Student', 'teststudent@acadlink.com', '$2y$10$1cyvLdhmTDucvftZ7m743emhAoJ3rjfhhLNUwdP8wIYsFenyGoXCS', 'tutee', 'active', '2026-11-24 09:19:21'),
(6, 'Test Tutor', 'testtutor@acadlink.com', '$2y$10$9FBa0e6eU2P8IIw7WT903OzzLlCgfG2/qBoxjCy6gk381ilASyQRK', 'tutor', 'deactivated', '2026-11-24 09:45:13');

INSERT IGNORE INTO `tutor_profiles` (`id`, `user_id`, `bio`, `status`, `created_at`) VALUES
(1, 2, 'I can help students with programming and mathematics.', 'active', '2026-11-24 08:58:19'),
(2, 3, 'I specialize in mathematics tutoring.', 'active', '2026-11-24 08:58:19'),
(3, 6, 'I teach programming and help students understand coding fundamentals.', 'inactive', '2026-11-24 09:46:52');

INSERT IGNORE INTO `tutoring_requests` (`id`, `tutee_id`, `tutor_id`, `subject`, `preferred_date`, `preferred_start_time`, `preferred_end_time`, `status`, `created_at`) VALUES
(1, 1, 2, 'Programming', '2026-12-01', '10:00:00', '11:00:00', 'accepted', '2026-11-24 08:58:19'),
(2, 1, 2, 'Programming', '2026-12-01', '09:30:00', '10:30:00', 'declined', '2026-11-24 08:58:19'),
(3, 1, 2, 'Programming', '2026-12-01', '09:00:00', '10:00:00', 'accepted', '2026-11-24 08:58:19'),
(4, 5, 2, 'Programming', '2026-12-01', '10:00:00', '12:00:00', 'accepted', '2026-11-24 10:23:38'),
(5, 1, 2, 'Programming', '2026-12-02', '13:00:00', '14:00:00', 'accepted', '2026-11-29 13:44:21'),
(6, 1, 2, 'Mathematics', '2026-12-01', '14:00:00', '15:00:00', 'accepted', '2026-11-29 15:45:32'),
(7, 1, 2, 'Programming', '2026-11-30', '14:00:00', '15:00:00', 'accepted', '2026-11-29 16:10:14');

INSERT IGNORE INTO `tutor_subjects` (`id`, `tutor_profile_id`, `subject`) VALUES
(1, 1, 'Programming'),
(2, 1, 'Mathematics'),
(3, 2, 'Mathematics'),
(5, 3, 'Programming');

INSERT IGNORE INTO `tutor_availability` (`id`, `tutor_profile_id`, `available_day`, `start_time`, `end_time`) VALUES
(2, 2, 'Tuesday', '08:00:00', '12:00:00'),
(4, 3, 'Tuesday', '08:00:00', '12:00:00'),
(12, 1, 'Monday', '08:00:00', '12:00:00'),
(14, 1, 'Wednesday', '08:00:00', '12:00:00'),
(15, 1, 'Thursday', '08:00:00', '12:00:00'),
(16, 1, 'Friday', '08:00:00', '12:00:00'),
(17, 1, 'Monday', '13:00:00', '20:00:00'),
(19, 1, 'Wednesday', '13:00:00', '20:00:00'),
(20, 1, 'Thursday', '13:00:00', '20:00:00'),
(21, 1, 'Friday', '13:00:00', '20:00:00'),
(22, 1, 'Tuesday', '08:00:00', '12:00:00'),
(23, 1, 'Tuesday', '13:00:00', '17:00:00');

INSERT IGNORE INTO `sessions` (`id`, `request_id`, `tutor_id`, `tutee_id`, `session_date`, `start_time`, `end_time`, `status`, `created_at`) VALUES
(1, 3, 2, 1, '2026-12-01', '09:00:00', '10:00:00', 'completed', '2026-11-24 08:58:19'),
(2, 1, 2, 1, '2026-12-01', '10:00:00', '11:00:00', 'cancelled', '2026-11-25 06:35:27'),
(5, 5, 2, 1, '2026-12-02', '13:00:00', '14:00:00', 'completed', '2026-11-29 13:46:39'),
(6, 4, 2, 5, '2026-12-01', '10:00:00', '12:00:00', 'scheduled', '2026-11-29 15:58:29'),
(7, 6, 2, 1, '2026-12-01', '14:00:00', '15:00:00', 'scheduled', '2026-11-29 16:03:26'),
(8, 7, 2, 1, '2026-11-30', '14:00:00', '15:00:00', 'scheduled', '2026-11-29 16:10:44');

INSERT IGNORE INTO `session_feedback` (`id`, `session_id`, `tutee_id`, `rating`, `comment`, `created_at`) VALUES
(1, 1, 1, 5, 'The tutor explained the programming concepts clearly.', '2026-11-26 11:06:51'),
(2, 5, 1, 5, 'very effective tutor! it is a great experience', '2026-11-29 13:56:57');

INSERT IGNORE INTO `notes` (`id`, `title`, `created_at`) VALUES
(1, 'Welcome! This note came from database.sql', '2026-11-29 14:24:25'),
(2, 'Edit or delete me to test your API', '2026-11-29 14:24:25');

COMMIT;
