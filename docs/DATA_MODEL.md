# Data Model — DJV Run Club

This document describes the initial logical model. Inspect the live schema before writing migrations. Adapt names and columns to existing conventions.

## 1. Core entities

### `members`
- `id` UUID primary key
- `full_name`
- `date_of_birth` nullable
- `gender` nullable
- `email` nullable, normalised
- `contact_number` nullable
- `running_experience` nullable
- `preferred_distance` nullable
- `strava_athlete_name` nullable
- `status`
- `created_at`
- `updated_at`

### `emergency_contacts`
- `id`
- `member_id` foreign key
- `contact_name`
- `relationship` nullable
- `contact_number`

### `member_consents`
- `id`
- `member_id`
- `consent_type`
- `document_version`
- `accepted_at` nullable
- `evidence_storage_path` nullable

Do not infer consent from an OCR checkbox unless the source is sufficiently clear and reviewed.

### `events`
- `id`
- `name`
- `description` nullable
- `venue`
- `event_date`
- `start_time`
- `end_time` nullable
- `matching_window_before_minutes`
- `matching_window_after_minutes`
- `expected_distance_meters` nullable
- `status` (`UPCOMING`, `COMPLETED`, `CANCELLED`)
- `created_at`
- `updated_at`

### `running_activities`
- `id`
- `member_id` foreign key
- `event_id` nullable foreign key
- `activity_type` (`PERSONAL`, `CLUB`)
- `classification_status` (`AUTO_MATCHED`, `PERSONAL_NO_MATCH`, `NEEDS_REVIEW`, `MANUALLY_CORRECTED`)
- `source_activity_type`
- `activity_title` nullable
- `activity_started_at` nullable timestamp
- `activity_local_date` nullable date
- `distance_meters` nullable numeric/integer
- `moving_time_seconds` nullable integer
- `average_pace_seconds_per_km` nullable numeric
- `elevation_gain_meters` nullable numeric
- `screenshot_storage_path`
- `ocr_status`
- `created_at`
- `updated_at`

### `event_registrations`
- `id` UUID primary key
- `event_id` foreign key to `events`
- `member_id` foreign key to `members`
- `status` (`REGISTERED`, `CANCELLED`)
- `created_at`

One member can register once per event. The administrator can view registered active members for the next upcoming event.

Use a separate review/exception status if required. Do not overload one status column with unrelated concepts.

### `uploaded_documents`
- `id`
- `member_id` nullable
- `document_type` (`REGISTRATION_PDF`, `STRAVA_SCREENSHOT`)
- `storage_path`
- `original_filename`
- `mime_type`
- `file_size_bytes`
- `processing_status`
- `created_at`

### `activity_processing_logs`
Store non-sensitive processing outcomes, parser version and error category. Avoid retaining unnecessary personal data or raw sensitive OCR content.

### `audit_logs`
Record important administrator corrections and destructive actions with actor, entity, action, timestamp and minimal before/after data appropriate to the privacy requirements.

## 2. Relationships
- One member has zero or many emergency contacts.
- One member has zero or many consent records.
- One member has zero or many running activities.
- One event has zero or many associated running activities.
- An activity may have zero or one associated event.
- Uploaded documents may be associated with a member or an activity.

## 3. Constraints and indexes
Consider:
- Index `members(status)`.
- Unique normalised member email where email is present, subject to product policy.
- Index `events(event_date, status)`.
- Index `running_activities(member_id, activity_local_date)`.
- Index `running_activities(event_id)`.
- Index `running_activities(activity_type, activity_local_date)`.
- Appropriate constraints for non-negative distance and moving time.
- Foreign keys with deliberate delete behaviour.

Do not cascade-delete historical activity records when a member is deactivated.

## 4. Units and timezone
- Distance: metres.
- Moving time: seconds.
- Pace: seconds per kilometre.
- Event date/time: local club time in `Asia/Kuala_Lumpur`; define database storage and conversion consistently.
- Activity timestamp: retain the best available timestamp and derive the Malaysia local date for event matching.

## 5. Storage paths
Use private buckets. Suggested logical prefixes:
- `registration-documents/{member-id}/...`
- `activity-screenshots/{member-id}/...`

Use generated storage names rather than trusting user-supplied filenames. Apply restrictive storage policies.
