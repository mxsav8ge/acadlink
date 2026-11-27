# My System: AcadLink – Peer Tutoring Matcher

**Developer:** Mica Joy Labis (BSIT-3D)

## The Problem in My Own Words
First-year students at LCC sometimes have difficulty understanding programming and mathematics subjects. Upper-year students are willing to help as tutors, but students often struggle to find someone because tutoring arrangements are usually made through group chats.

AcadLink will provide a platform where students can find available tutors based on their requested subject and schedule.

## Roles

| Role | What They Can Do |
|---|---|
| Tutee | Create tutoring requests, find available tutors, view their own requests and sessions, submit feedback ratings after completed sessions, and reset forgotten passwords through email. |
| Tutor | Create and update their profile, select subjects they can teach, set their available schedules, accept or decline tutoring requests, and reset forgotten passwords through email. |
| Adviser | View all tutoring sessions, monitor tutoring activities, deactivate tutor accounts, and reset forgotten passwords through email. |

## Resources (Database Tables)

| Resource | Fields |
|---|---|
| Users | id, full_name, email, password, role, status, created_at |
| Tutor Profiles | id, user_id, bio, status, created_at |
| Tutor Subjects | id, tutor_profile_id, subject |
| Tutor Availability | id, tutor_profile_id, available_day, start_time, end_time |
| Tutoring Requests | id, tutee_id, tutor_id, subject, preferred_date, preferred_start_time, preferred_end_time, status, created_at |
| Sessions | id, request_id, tutor_id, tutee_id, session_date, start_time, end_time, status, created_at |
| Session Feedback | id, session_id, tutee_id, rating, comment, created_at |
| Password Resets | id, user_id, token_hash, expires_at, created_at |

## Key Feature

AcadLink matches tutors by checking whether their teaching subjects match the tutee's requested subject and whether their available schedules cover the requested time.

PHP performs these checks on the server to make sure the suggested tutors are qualified and available. The system also prevents tutors and tutees from having overlapping scheduled sessions.

<<<<<<< HEAD
- Tutees can create tutoring requests and book sessions, but they can only view their own requests and sessions.
- Tutors can manage their own profiles, subjects, and available schedules.
- Tutors can only accept or decline tutoring requests sent to them.
- Advisers can view all tutoring sessions and deactivate tutors.
- A tutor cannot have two bookings scheduled at the same time.
- Only authorized users can access features based on their assigned roles.
=======
## Additional Features

### Forgot Password

AcadLink allows users to reset forgotten passwords through their registered email addresses. The system sends a secure, time-limited password reset link using email delivery. Users can create a new password after successfully verifying their reset token.

## Rules (Who Can Do What)

1. Tutees can create tutoring requests and book sessions, but they can only view their own requests and sessions.
2. Tutors can manage their own profiles, subjects, and available schedules.
3. Tutors can only accept or decline tutoring requests assigned to them.
4. Advisers can view all tutoring sessions and deactivate tutor accounts.
5. Advisers can view tutoring sessions but cannot manage or change their status.
6. A tutor cannot have two overlapping scheduled sessions at the same time.
7. Tutees cannot have two overlapping scheduled sessions at the same time.
8. Only authorized users can access features based on their assigned roles.
9. Only tutees can submit feedback for their own completed sessions.
10. Feedback ratings must be between 1 and 5.
11. Each session can only receive one feedback submission.
12. Feedback cannot be submitted for cancelled or unfinished sessions.
13. All registered users can request a password reset using their registered email address.
14. Password reset links must use secure tokens and expire after a limited time.
15. Each password reset token can only be used once.
>>>>>>> 2280ef4 ( Activity 3 and 4: Database and Backend API)
