-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 07, 2026 at 07:08 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `it304_local`
--

-- --------------------------------------------------------

--
-- Table structure for table `notes`
--

CREATE TABLE `notes` (
  `id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notes`
--

INSERT INTO `notes` (`id`, `title`, `created_at`) VALUES
(1, 'Welcome! This note came from database.sql', '2026-11-29 14:24:25'),
(2, 'Edit or delete me to test your API', '2026-11-29 14:24:25');

-- --------------------------------------------------------

--
-- Table structure for table `password_recoveries`
--

CREATE TABLE `password_recoveries` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `answer_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `otp_hash` varchar(255) DEFAULT NULL,
  `otp_expires_at` datetime DEFAULT NULL,
  `otp_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `otp_verified_at` datetime DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `security_questions`
--

CREATE TABLE `security_questions` (
  `user_id` int(11) NOT NULL,
  `question` varchar(255) NOT NULL,
  `answer_hash` varchar(255) NOT NULL,
  `failed_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` datetime DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `security_questions`
--

INSERT INTO `security_questions` (`user_id`, `question`, `answer_hash`, `failed_attempts`, `locked_until`, `updated_at`) VALUES
(4, 'What was the name of your first school?', '$2y$10$QgushNSjCJwpEF1tlFTskeNmK6MYFHt3xSgCkxKdrnvmKPfqFdbZW', 0, NULL, '2026-12-07 06:01:08');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `tutor_id` int(11) NOT NULL,
  `tutee_id` int(11) NOT NULL,
  `session_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `status` enum('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sessions`
--

INSERT INTO `sessions` (`id`, `request_id`, `tutor_id`, `tutee_id`, `session_date`, `start_time`, `end_time`, `status`, `created_at`) VALUES
(1, 3, 2, 1, '2026-12-01', '09:00:00', '10:00:00', 'completed', '2026-11-24 08:58:19'),
(2, 1, 2, 1, '2026-12-01', '10:00:00', '11:00:00', 'cancelled', '2026-11-25 06:35:27'),
(5, 5, 2, 1, '2026-12-02', '13:00:00', '14:00:00', 'completed', '2026-11-29 13:46:39'),
(6, 4, 2, 5, '2026-12-01', '10:00:00', '12:00:00', 'scheduled', '2026-11-29 15:58:29'),
(7, 6, 2, 1, '2026-12-01', '14:00:00', '15:00:00', 'scheduled', '2026-11-29 16:03:26'),
(8, 7, 2, 1, '2026-11-30', '14:00:00', '15:00:00', 'scheduled', '2026-11-29 16:10:44');

-- --------------------------------------------------------

--
-- Table structure for table `session_feedback`
--

CREATE TABLE `session_feedback` (
  `id` int(11) NOT NULL,
  `session_id` int(11) NOT NULL,
  `tutee_id` int(11) NOT NULL,
  `rating` tinyint(4) NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `session_feedback`
--

INSERT INTO `session_feedback` (`id`, `session_id`, `tutee_id`, `rating`, `comment`, `created_at`) VALUES
(1, 1, 1, 5, 'The tutor explained the programming concepts clearly.', '2026-11-26 11:06:51'),
(2, 5, 1, 5, 'very effective tutor! it is a great experience', '2026-11-29 13:56:57');

-- --------------------------------------------------------

--
-- Table structure for table `tutoring_requests`
--

CREATE TABLE `tutoring_requests` (
  `id` int(11) NOT NULL,
  `tutee_id` int(11) NOT NULL,
  `tutor_id` int(11) NOT NULL,
  `subject` varchar(100) NOT NULL,
  `preferred_date` date NOT NULL,
  `preferred_start_time` time NOT NULL,
  `preferred_end_time` time NOT NULL,
  `status` enum('pending','accepted','declined','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tutoring_requests`
--

INSERT INTO `tutoring_requests` (`id`, `tutee_id`, `tutor_id`, `subject`, `preferred_date`, `preferred_start_time`, `preferred_end_time`, `status`, `created_at`) VALUES
(1, 1, 2, 'Programming', '2026-12-01', '10:00:00', '11:00:00', 'accepted', '2026-11-24 08:58:19'),
(2, 1, 2, 'Programming', '2026-12-01', '09:30:00', '10:30:00', 'declined', '2026-11-24 08:58:19'),
(3, 1, 2, 'Programming', '2026-12-01', '09:00:00', '10:00:00', 'accepted', '2026-11-24 08:58:19'),
(4, 5, 2, 'Programming', '2026-12-01', '10:00:00', '12:00:00', 'accepted', '2026-11-24 10:23:38'),
(5, 1, 2, 'Programming', '2026-12-02', '13:00:00', '14:00:00', 'accepted', '2026-11-29 13:44:21'),
(6, 1, 2, 'Mathematics', '2026-12-01', '14:00:00', '15:00:00', 'accepted', '2026-11-29 15:45:32'),
(7, 1, 2, 'Programming', '2026-11-30', '14:00:00', '15:00:00', 'accepted', '2026-11-29 16:10:14');

-- --------------------------------------------------------

--
-- Table structure for table `tutor_availability`
--

CREATE TABLE `tutor_availability` (
  `id` int(11) NOT NULL,
  `tutor_profile_id` int(11) NOT NULL,
  `available_day` enum('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tutor_availability`
--

INSERT INTO `tutor_availability` (`id`, `tutor_profile_id`, `available_day`, `start_time`, `end_time`) VALUES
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

-- --------------------------------------------------------

--
-- Table structure for table `tutor_profiles`
--

CREATE TABLE `tutor_profiles` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `bio` text DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tutor_profiles`
--

INSERT INTO `tutor_profiles` (`id`, `user_id`, `bio`, `status`, `created_at`) VALUES
(1, 2, 'I can help students with programming and mathematics.', 'active', '2026-11-24 08:58:19'),
(2, 3, 'I specialize in mathematics tutoring.', 'active', '2026-11-24 08:58:19'),
(3, 6, 'I teach programming and help students understand coding fundamentals.', 'inactive', '2026-11-24 09:46:52');

-- --------------------------------------------------------

--
-- Table structure for table `tutor_subjects`
--

CREATE TABLE `tutor_subjects` (
  `id` int(11) NOT NULL,
  `tutor_profile_id` int(11) NOT NULL,
  `subject` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tutor_subjects`
--

INSERT INTO `tutor_subjects` (`id`, `tutor_profile_id`, `subject`) VALUES
(2, 1, 'Mathematics'),
(1, 1, 'Programming'),
(3, 2, 'Mathematics'),
(5, 3, 'Programming');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('tutee','tutor','adviser') NOT NULL,
  `status` enum('active','deactivated') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `password`, `role`, `status`, `created_at`) VALUES
(1, 'Alex Tutee', 'tutee@acadlink.com', '$2y$10$s/AKAvMWTzQIqhs5HDzFxOaWKYRe.xMSFi.RvSfqExwesJJKm4Rc2', 'tutee', 'active', '2026-11-24 08:58:19'),
(2, 'Jamie Tutor', 'tutor1@acadlink.com', '$2y$10$tnUONjSPjHh0VjfXCSJvKOc27Bny5SlHrzJBHPhRu3n5vRWRl14au', 'tutor', 'active', '2026-11-24 08:58:19'),
(3, 'Taylor Tutor', 'tutor2@acadlink.com', '$2y$10$GRGshKTLdZLocU3LqxkrAuFeTt4ZWsVRuBstBIxRFkOGA.6d5T0ce', 'tutor', 'active', '2026-11-24 08:58:19'),
(4, 'Morgan Adviser', 'adviser@acadlink.com', '$2y$10$fmoFHx4frCLX5LZN3XIMPemlqOz6j1pHVzENVHYvER7/AbCJyjKSi', 'adviser', 'active', '2026-11-24 08:58:19'),
(5, 'Test Student', 'teststudent@acadlink.com', '$2y$10$1cyvLdhmTDucvftZ7m743emhAoJ3rjfhhLNUwdP8wIYsFenyGoXCS', 'tutee', 'active', '2026-11-24 09:19:21'),
(6, 'Test Tutor', 'testtutor@acadlink.com', '$2y$10$9FBa0e6eU2P8IIw7WT903OzzLlCgfG2/qBoxjCy6gk381ilASyQRK', 'tutor', 'deactivated', '2026-11-24 09:45:13');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `notes`
--
ALTER TABLE `notes`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_recoveries`
--
ALTER TABLE `password_recoveries`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_user_recovery` (`user_id`),
  ADD UNIQUE KEY `unique_recovery_token_hash` (`token_hash`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_user_reset` (`user_id`),
  ADD UNIQUE KEY `unique_token_hash` (`token_hash`);

--
-- Indexes for table `security_questions`
--
ALTER TABLE `security_questions`
  ADD PRIMARY KEY (`user_id`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `request_id` (`request_id`),
  ADD KEY `tutee_id` (`tutee_id`),
  ADD KEY `idx_session_tutor_date` (`tutor_id`,`session_date`);

--
-- Indexes for table `session_feedback`
--
ALTER TABLE `session_feedback`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `session_id` (`session_id`),
  ADD KEY `tutee_id` (`tutee_id`);

--
-- Indexes for table `tutoring_requests`
--
ALTER TABLE `tutoring_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_request_tutee` (`tutee_id`),
  ADD KEY `idx_request_tutor` (`tutor_id`);

--
-- Indexes for table `tutor_availability`
--
ALTER TABLE `tutor_availability`
  ADD PRIMARY KEY (`id`),
  ADD KEY `tutor_profile_id` (`tutor_profile_id`);

--
-- Indexes for table `tutor_profiles`
--
ALTER TABLE `tutor_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `tutor_subjects`
--
ALTER TABLE `tutor_subjects`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tutor_profile_id` (`tutor_profile_id`,`subject`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `notes`
--
ALTER TABLE `notes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `password_recoveries`
--
ALTER TABLE `password_recoveries`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `sessions`
--
ALTER TABLE `sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `session_feedback`
--
ALTER TABLE `session_feedback`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `tutoring_requests`
--
ALTER TABLE `tutoring_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `tutor_availability`
--
ALTER TABLE `tutor_availability`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `tutor_profiles`
--
ALTER TABLE `tutor_profiles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `tutor_subjects`
--
ALTER TABLE `tutor_subjects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `password_recoveries`
--
ALTER TABLE `password_recoveries`
  ADD CONSTRAINT `fk_password_recoveries_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `fk_password_resets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `security_questions`
--
ALTER TABLE `security_questions`
  ADD CONSTRAINT `fk_security_questions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `tutoring_requests` (`id`),
  ADD CONSTRAINT `sessions_ibfk_2` FOREIGN KEY (`tutor_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `sessions_ibfk_3` FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `session_feedback`
--
ALTER TABLE `session_feedback`
  ADD CONSTRAINT `session_feedback_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`),
  ADD CONSTRAINT `session_feedback_ibfk_2` FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `tutoring_requests`
--
ALTER TABLE `tutoring_requests`
  ADD CONSTRAINT `tutoring_requests_ibfk_1` FOREIGN KEY (`tutee_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `tutoring_requests_ibfk_2` FOREIGN KEY (`tutor_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `tutor_availability`
--
ALTER TABLE `tutor_availability`
  ADD CONSTRAINT `tutor_availability_ibfk_1` FOREIGN KEY (`tutor_profile_id`) REFERENCES `tutor_profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tutor_profiles`
--
ALTER TABLE `tutor_profiles`
  ADD CONSTRAINT `tutor_profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tutor_subjects`
--
ALTER TABLE `tutor_subjects`
  ADD CONSTRAINT `tutor_subjects_ibfk_1` FOREIGN KEY (`tutor_profile_id`) REFERENCES `tutor_profiles` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
