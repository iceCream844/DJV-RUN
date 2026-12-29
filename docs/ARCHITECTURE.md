# Architecture — DJV Run Club

## 1. Overview
The MVP is a browser-first React application backed by Supabase. Vercel hosts the frontend. PDF and image processing runs in the administrator's browser, so no always-on personal computer or dedicated OCR server is required.

## 2. Logical architecture

```text
Admin browser
  |
  +-- React / Vite UI
  |     +-- Authentication
  |     +-- Members
  |     +-- Events
  |     +-- Document upload
  |     +-- Activity upload
  |     +-- Dashboard / leaderboard
  |
  +-- Browser processing
  |     +-- PDF.js text extraction
  |     +-- pdf-lib form field inspection
  |     +-- Tesseract.js OCR in Web Worker
  |     +-- Parsing / validation services
  |
  +-- Supabase client
        +-- Supabase Auth
        +-- PostgreSQL
        +-- Private Storage
```

## 3. Processing location
Browser OCR is performed on the device currently using the application. The administrator's computer can be switched off after the upload has been processed and saved. The saved records and files remain in Supabase, subject to the provider's availability and plan limits.

Browser OCR does not run after the browser is closed. If asynchronous background processing is later required, evaluate a server-side function or queue as a separate enhancement.

## 4. Suggested frontend modules
- `features/auth`
- `features/members`
- `features/events`
- `features/documents`
- `features/activities`
- `features/leaderboard`
- `features/dashboard`
- `services/supabase`
- `services/pdf`
- `services/ocr`
- `services/activity-parser`
- `services/event-matching`
- `services/analytics`
- `components/common`
- `utils`

Adapt to the existing repository; do not force a folder structure if a clear convention already exists.

## 5. Service boundaries
- PDF service: inspect PDF, extract text and form fields, render pages for OCR if needed.
- OCR service: manage Tesseract worker lifecycle and return raw text/recognition metadata.
- Registration parser: map extracted text to registration fields and validation errors.
- Activity parser: map OCR text to candidate Strava activity fields.
- Member matching service: resolve athlete name to member mapping.
- Event matching service: classify activity against event schedule.
- Activity service: deduplicate, persist and update records.
- Analytics service: calculate statistics from persisted activities.

Presentation components must not implement these business rules.

## 6. Data flow: registration
Upload -> validate file -> inspect PDF -> extract text/form fields -> OCR fallback if needed -> parse fields -> validate -> admin review -> approve -> save member and consent data -> store original file privately.

## 7. Data flow: Strava activity
Upload -> validate image -> preprocess if needed -> OCR in browser -> parse candidate fields -> validate activity type and metrics -> identify member -> detect duplicates -> match event -> save automatically if reliable, otherwise create exception -> refresh analytics.

## 8. Reliability
- Use progress and cancellation states for long browser processing.
- Handle worker initialisation failures and provide retry.
- Avoid blocking the UI thread.
- Do not lose a record if storage succeeds but database persistence fails; design a recoverable sequence and report partial failures.
- Make processing idempotent where possible.
- Do not claim background processing continues after the browser closes unless a server-side processor has actually been implemented.
