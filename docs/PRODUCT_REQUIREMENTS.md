# Product Requirements — DJV Run Club

## 1. Purpose
Provide a simple internal system that helps the administrator manage DJV Run Club and encourages members to run consistently through visible progress and leaderboards.

## 2. Users and access
### Administrator
Can authenticate, manage members and events, upload documents and activity screenshots, correct records, and view analytics.

### Members
Do not have application accounts in the initial release. They submit the existing registration form to the administrator and continue using Strava independently.

## 3. Functional modules

### 3.1 Admin authentication
- Secure Supabase Auth login.
- Protected routes and persistent session.
- Logout.
- Only authorised administrator accounts can access member, document, activity and event data.

### 3.2 Registration and membership
- Upload the existing DJV registration PDF.
- Extract text and fillable fields first; use browser OCR for scanned pages.
- Present extracted details in an editable review screen.
- Require administrator approval before creating an active member.
- Prevent duplicate members using normalised email and suitable secondary checks.
- Store the original PDF in private storage.
- Manage member profile, status and emergency contact details.
- Preserve consent details and document version where available.

Fields in the supplied registration form include full name, date of birth, gender, contact number, email, emergency contact details, running experience, preferred distance, medical conditions/allergies and declarations. Guardian consent is required for under-18 participants according to the form.

### 3.3 Event management
- Create, edit, cancel and view events.
- Store event name, description, venue, date, start/end time, expected distance and status.
- Show the next upcoming event prominently.
- Members may see the names of registered participants for the current upcoming event; contact details remain administrator-only.
- Retain past events for activity matching and historical reporting.

### 3.4 Running activity import
- Administrator uploads Strava screenshots.
- Browser OCR extracts visible activity information.
- Parse athlete name, activity type, date/time, distance, moving time, pace and optional elevation.
- Match athlete to a member using an explicit mapping where necessary.
- Reject non-running activity types from running statistics.
- Detect duplicates.
- Automatically save reliable records.
- Route ambiguous or incomplete records to an exception queue.
- Permit administrator correction and deletion with audit history.

### 3.5 Activity classification
Each activity is either:
- `PERSONAL`: no eligible DJV event match.
- `CLUB`: confidently matched to one eligible DJV event.
- `NEEDS_REVIEW`: ambiguous event match or insufficient evidence.

Do not infer club attendance from date alone. Use the configured event time window and any available evidence. A match is an inferred association, not independent proof of attendance.

### 3.6 Dashboard
Display actual database-derived information:
- Next DJV event, date, venue and time.
- Total active members.
- Total club activities and participation.
- Running distance and session trends.
- Selected member's average pace, monthly sessions, total sessions and distance.
- Leaderboard summaries.

Desktop may use a three-column layout. Mobile must use a readable single-column layout.

### 3.7 Leaderboards
Provide:
- Total running distance.
- Total running sessions.
- Average pace, with eligibility rules and distance categories.
- DJV club participation.
- Monthly and all-time views.

Personal runs count toward general running statistics but not club participation.

### 3.8 Achievements
Initial achievements may include first run, distance milestones, session milestones and monthly club challenges. Calculate them from real activity records.

## 4. Non-functional requirements
- Mobile-first, usable in Safari and desktop browsers.
- PWA support where practical.
- Secure admin-only access.
- Private document and screenshot storage.
- Low recurring operating cost.
- No mandatory paid AI service.
- No dedicated OCR server for the MVP.
- Maintainable JavaScript codebase.

## 5. Out of scope for MVP
- Member accounts and member login.
- Strava API/OAuth.
- Apple Health integration.
- Automatic synchronisation from fitness platforms.
- Public exposure of member medical or emergency-contact data.
- Guaranteed verification of activity authenticity from screenshots.
