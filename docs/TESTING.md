# Testing Strategy — DJV Run Club

## 1. General
Test business logic independently from React components. Use the test framework already present in the repository where possible. Do not add a new framework without reason.

## 2. Unit tests
### Parsing
- Strava distance in kilometres and miles.
- Moving time formats.
- Pace formats.
- Supported date formats.
- Missing and malformed fields.
- Activity type allowlist.
- OCR label variants.

### Calculations
- Pace from distance and moving time.
- Aggregate pace using total time / total distance.
- Total distance and sessions.
- Monthly boundaries in `Asia/Kuala_Lumpur`.
- Club participation excludes personal activities.

### Event matching
- Exactly one event matches.
- Same date but outside matching window.
- No event on date.
- Multiple events match.
- Cancelled event.
- Missing/uncertain activity timestamp.
- Daylight/timezone conversion edge cases as applicable.

### Duplicate detection
- Exact duplicate.
- Same activity in a different screenshot.
- Similar but distinct activities.
- Missing fields.

## 3. Fixture-based extraction tests
Create a small, privacy-safe fixture set:
- Digital registration PDF.
- Scanned registration PDF.
- Fillable registration PDF if available.
- Strava run screenshot.
- Trail run screenshot.
- Cycling screenshot.
- Low-quality or cropped screenshot.

For each fixture, record expected output and known limitations. Use redacted or synthetic test data unless permission is available for real member data.

## 4. Integration tests
- Member approval creates the expected records.
- Upload metadata and private storage paths persist.
- Activity save and duplicate protection work.
- Correcting an activity updates derived analytics.
- RLS blocks unauthorised access.
- Storage policies prevent public document access.

## 5. UI tests
- Admin login/logout.
- Protected route behaviour.
- PDF upload and review.
- Screenshot upload and progress.
- Exception handling.
- Member and event CRUD.
- Dashboard empty/loading/error states.
- Mobile and desktop layouts.

## 6. Acceptance checklist
A test is complete only when the expected result is asserted. Report commands run and their actual results. Do not claim manual visual testing unless it was performed.
