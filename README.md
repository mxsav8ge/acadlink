# My system: AcadLink – Peer Tutoring Matcher

**Developer:** Mica Joy Labis (BSIT-3D)

### The problem in my own words

First-year students at LCC sometimes have difficulty understanding programming and mathematics subjects. Upper-year students are willingly to help as tutors, but students often struggle to find someone because tutoring arrangements are usually made through group chats. AcadLink will provide a platform where students can find available tutors based on their requested subject and schedule.

### Roles

| Role | What they can do |
|---|---|
| Tutee | Create tutoring requests, book available sessions, view their own requests and sessions, and submit feedback ratings. |
| Tutor | Create and update their profile, select subjects they can teach, set their available schedules, and accept or decline tutoring requests. |
| Adviser | View all tutoring sessions, monitor tutoring activities, and deactivate tutor accounts when necessary. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Tutor Profiles | id, user_id, subjects, available_days, available_start_time, available_end_time, status |
| Tutoring Requests | id, tutee_id, subject, preferred_date, preferred_start_time, preferred_end_time, status |
| Sessions | id, request_id, tutor_id, tutee_id, session_date, start_time, end_time, status, feedback_rating |

### Key feature

AcadLink will suggest tutors by checking whether their teaching subjects match the tutee's requested subject and whether their available schedules overlap with the requested time. PHP will perform these checks on the server to make sure the suggested tutors are qualified and available. It will also prevent a tutor from being booked for two sessions at the same time.

### Rules (who can do what)

- Tutees can create tutoring requests and book sessions, but they can only view their own requests and sessions.
- Tutors can manage their own profiles, subjects, and available schedules.
- Tutors can only accept or decline tutoring requests sent to them.
- Advisers can view all tutoring sessions and deactivate tutors.
- A tutor cannot have two bookings scheduled at the same time.
- Only authorized users can access features based on their assigned roles.