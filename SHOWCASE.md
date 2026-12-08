# AcadLink — Peer Tutoring Matcher

![AcadLink campus banner](showcase/banner.png)

AcadLink is a peer tutoring platform for connecting students who need academic support with tutors who can help. It replaces informal chat-based coordination with a structured workflow for finding tutors, requesting sessions, managing availability, and tracking tutoring outcomes.

## What it does

- **Matches tutees with tutors** by subject, date, and available time.
- **Coordinates tutoring requests and sessions** with role-based access for tutees, tutors, and advisers.
- **Prevents scheduling conflicts** by checking tutor availability and existing sessions on the PHP API.
- **Supports tutors** with profile, subject, weekly availability, break, and day-off management.
- **Tracks outcomes** through session statuses and one-time feedback after completed sessions.
- **Gives advisers visibility** into tutoring sessions, feedback, and tutor accounts.

## How to use it

1. Register or sign in as a tutee, tutor, or adviser.
2. Tutors add a profile, teaching subjects, and available hours.
3. Tutees search for tutors by subject and schedule, then send a request.
4. Tutors review incoming requests and accept or decline them. Accepted sessions are checked for conflicts before booking.
5. After a session, users update its status; tutees can leave feedback when it is complete.
6. Advisers can monitor sessions and feedback across the platform.

## Built with

React and Vite for the web app, Expo and React Native for the mobile app, PHP for the API, and MySQL for data storage.

## Run locally

See [README.md](README.md) for the complete XAMPP, database, web, and Expo setup instructions.
