# AcadLink – Peer Tutoring Matcher

**Developer:** Mica Joy Labis (BSIT-3D)  
**Stack:** React (Vite) + PHP API (`api/`) + MySQL (`database.sql`)

---

## The Problem in My Own Words

First-year students at LCC often struggle with programming and mathematics subjects, while upper-year students are willing to help as peer tutors. Today, tutoring is arranged informally through group chats, causing requests to get buried, schedules to clash, and advisers to have no visibility into tutoring hours.

**AcadLink** solves this by providing a structured peer tutoring platform that automatically matches tutees with qualified, available tutors based on subject and overlapping schedules—while preventing double bookings on the server.

---

## System Flow

```mermaid
flowchart LR
    A[Visitor / Homepage] --> B[Sign In or Register]
    B --> C{User Role}

    C -->|Tutee| T1[Search Tutors by Subject & Schedule]
    T1 --> T2[Confirm & Send Tutoring Request]
    T2 --> T3[Track Request Status]
    T3 --> T4[Attend Scheduled Session]
    T4 --> T5[Submit 1–5 Star Feedback]

    C -->|Tutor| U1[Set Bio, Subjects & Weekly Availability]
    U1 --> U2[Manage Breaks / Day Off in Schedule Calendar]
    U2 --> U3[Accept or Decline Incoming Requests]
    U3 --> U4[View Booked Sessions & Student Reviews]

    C -->|Adviser| V1[Monitor All Tutoring Sessions]
    V1 --> V2[Review Session Feedback & Hours]
    V2 --> V3[Manage / Deactivate Tutor Accounts]
```

### End-to-End Workflow
1. **Authentication & Routing:** Users land on the homepage (`/`), register or sign in (`/login`, `/register`), or recover access at `/forgot-password` using their configured security question and a short-lived demo OTP. Sessions persist via PHP sessions (`api/me.php`).
2. **Tutor Setup:** Tutors configure their teaching subjects and weekly open time slots (including multi-day ranges, breaks, and day-offs).
3. **Smart Matching (Tutee):** Tutees enter a subject, date, and time window. PHP queries only active tutors who teach that subject, have an open availability window covering the requested time, and have no overlapping booked sessions.
4. **Booking & Conflict Prevention:** Tutees confirm and send a request. When the tutor accepts it (either from the request card or directly inside the 1-hour Schedule Calendar timeline), PHP verifies no schedule conflict exists for either user and creates a `scheduled` session.
5. **Completion, Feedback & Oversight:** After a session is marked `completed`, the tutee submits a one-time 1–5 star rating and comment. Tutors view their received reviews and average rating, while advisers monitor all sessions, feedback, and tutor accounts.

---

## Roles

| Role | What They Can Do |
| --- | --- |
| **Tutee** | Search matched tutors by subject and schedule, send and cancel tutoring requests, view their own requests and sessions (Cards/Table), submit one-time 1–5 star feedback for completed sessions, and recover a forgotten password using their configured security question and demo OTP. |
| **Tutor** | Manage their profile, teaching subjects, and weekly availability (add/edit/delete slots, block breaks, mark day off), view an interactive Schedule Calendar & 1-hour timeline, accept or decline incoming requests, view booked sessions and received feedback, and recover a forgotten password using their configured security question and demo OTP. |
| **Adviser** | Monitor all tutoring sessions across the platform (Cards/Table), view session feedback and tutoring activity, deactivate tutor accounts, and recover a forgotten password using their configured security question and demo OTP. |

---

## Resources (Database Tables)

| Resource | Fields |
| --- | --- |
| **Users** | `id`, `full_name`, `email`, `password`, `role`, `status`, `created_at` |
| **Tutor Profiles** | `id`, `user_id`, `bio`, `status`, `created_at` |
| **Tutor Subjects** | `id`, `tutor_profile_id`, `subject` |
| **Tutor Availability** | `id`, `tutor_profile_id`, `available_day`, `start_time`, `end_time` |
| **Tutoring Requests** | `id`, `tutee_id`, `tutor_id`, `subject`, `preferred_date`, `preferred_start_time`, `preferred_end_time`, `status`, `created_at` |
| **Sessions** | `id`, `request_id`, `tutor_id`, `tutee_id`, `session_date`, `start_time`, `end_time`, `status`, `created_at` |
| **Session Feedback** | `id`, `session_id`, `tutee_id`, `rating`, `comment`, `created_at` |
| **Security Questions** | `user_id`, `question`, `answer_hash`, `failed_attempts`, `locked_until` |
| **Password Recoveries** | `id`, `user_id`, `token_hash`, `otp_hash`, `otp_expires_at`, `otp_verified_at`, `expires_at` |

---

## Key Feature

AcadLink matches tutees with peer tutors by checking on the **PHP server** that:
1. The tutor is active and teaches the requested subject.
2. The tutor's weekly availability covers the entire requested time window.
3. Neither the tutor nor the tutee has an overlapping scheduled session at that date and time.

Enforcing these checks in PHP (not only in React) guarantees that double-bookings and unauthorized actions are blocked even if requests are sent directly to the API.

---

## Additional Features

- **Forgot & Reset Password:** Users verify their registered email, answer their configured security question, enter a random six-digit OTP, then set a new password. Security answers and OTPs are stored as password hashes; OTPs expire after five minutes, are single-use, and recovery attempts are rate-limited with a temporary account lock. The OTP is displayed in the browser for this demonstration, so this is not production-grade account recovery. Security questions are weaker than email or another independent verification method.
- **Interactive Schedule Calendar & Break Management:** Tutors can view a month calendar with 1-hour day slots showing available hours, breaks, pending requests (with inline Accept), and booked sessions, plus multi-day slot/break modals and one-click Day Off.
- **Flexible Session Views & Global Toasts:** Sessions support Cards (default) and Table views with status filtering and sorting, paired with global toast notifications across all actions.

---

## Rules (Who Can Do What)

1. Tutees can create tutoring requests and book sessions, but they can only view their own requests and sessions.
2. Tutors can manage their own profiles, subjects, and available schedules.
3. Tutors can only accept or decline tutoring requests assigned to them.
4. Advisers can view all tutoring sessions and deactivate tutor accounts.
5. Advisers can view tutoring sessions but cannot manage or change their status.
6. A tutor cannot have two overlapping scheduled sessions at the same time.
7. Tutees cannot have two overlapping scheduled sessions at the same time.
8. Only authorized users can access features based on their assigned roles (enforced in PHP).
9. Only tutees can submit feedback for their own completed sessions.
10. Feedback ratings must be between 1 and 5.
11. Each session can only receive one feedback submission.
12. Feedback cannot be submitted for cancelled or unfinished sessions.
13. Users must configure a security question before password recovery; new users do so during registration and existing users can configure it in Profile Settings.
14. Security answers are stored as password hashes and are never returned by the API.
15. Recovery tokens expire after ten minutes; demo OTPs expire after five minutes, are stored as hashes, and can only be verified once.
16. Five failed recovery attempts lock recovery for that account for fifteen minutes.
17. A password change consumes the recovery session.

---

## Project Structure

```text
it304-3d-labis-mica-joy/
├── api/
│   ├── lib/                      # Internal PHP helpers (blocked via .htaccess)
│   │   ├── .htaccess
│   │   ├── auth.php              # Session & role guards
│   │   ├── db.php                # PDO connection & JSON helpers
│   │   └── recovery.php          # Security question and attempt helpers
│   ├── config.local.example.php  # Copy to config.local.php (gitignored)
│   ├── adviser.php
│   ├── forgot-password.php
│   ├── health.php
│   ├── login.php / logout.php / me.php / register.php
│   ├── reset-password.php
│   ├── security-question.php
│   ├── verify-recovery-otp.php / verify-security-answer.php
│   ├── session-feedback.php
│   ├── sessions.php
│   ├── tutor-availability.php
│   ├── tutor-profile.php
│   ├── tutor-subjects.php
│   └── tutoring-requests.php
├── frontend/
│   ├── public/favicon.png
│   ├── src/
│   │   ├── assets/               # logo.png, hero.png
│   │   ├── components/           # TutorScheduleCalendar.jsx, ToastStack.jsx
│   │   ├── pages/                # HomePage, LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage
│   │   ├── api.js                # Relative /api/... client
│   │   ├── App.jsx               # URL router + role dashboards
│   │   └── App.css
│   └── dist/                     # Built production bundle (committed for deploy)
├── database.sql                  # Schema + sample data
├── PROJECT.md
└── README.md
```

---

## Running Locally (XAMPP + Vite)

1. Start **Apache** and **MySQL** in XAMPP.
2. For a new installation, create database `it304_local` and import `database.sql` in **phpMyAdmin** (`http://localhost/phpmyadmin`). For an existing installation, do not re-import the full dump.
3. Copy `api/config.local.example.php` to `api/config.local.php`, then set the database credentials.
4. For an existing installation, select its database in phpMyAdmin and run only the two `CREATE TABLE IF NOT EXISTS` statements under **Password recovery schema** in `database.sql`. Existing users should sign in and configure a recovery question in **Profile Settings**.
5. Verify the API at `http://localhost/it304-3d-labis-mica-joy/api/health.php` (should return `"db":"ok"`).
6. Run the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Before pushing to `dev`, always run `npm run build` inside `frontend/` and commit `frontend/dist`.
