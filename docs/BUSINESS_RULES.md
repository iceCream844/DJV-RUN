# Business Rules — DJV Run Club

## 1. Member lifecycle
- A submitted registration document is not an active membership.
- Extracted registration details must be reviewed and approved by an administrator.
- Normalised email should be unique where present.
- Member status values: `ACTIVE`, `INACTIVE`, `SUSPENDED`.
- Do not silently merge potentially duplicate members.

## 2. Activity eligibility
Only supported running activities contribute to running metrics. Examples include `Run` and `Trail Run`. Maintain an explicit configurable allowlist.

Cycling, walking, hiking, swimming and unknown activity types must not be counted as runs. Unknown types should be flagged rather than guessed.

## 3. Activity classification
Store an activity classification:
- `PERSONAL`
- `CLUB`
- `NEEDS_REVIEW`

A personal run is an activity not associated with an eligible DJV event.

A club run is an activity confidently matched to one DJV event.

### Matching
1. Convert the extracted activity timestamp to `Asia/Kuala_Lumpur` for local event comparison.
2. Find non-cancelled events on the local activity date.
3. Compare the activity start time against the event's configured matching window.
4. If exactly one event matches, associate it as `CLUB`.
5. If none match, classify as `PERSONAL`.
6. If multiple events match, or the timestamp is missing/uncertain, use `NEEDS_REVIEW`.
7. Do not classify an entire event date as club participation without checking time.
8. Make matching-window rules configurable and document their defaults.

An event match is an inferred classification, not proof that the member physically attended.

## 4. Statistics
- Store distance as integer metres.
- Store moving time as integer seconds.
- Store pace as integer seconds per kilometre when calculable.
- `total_distance` includes eligible personal and club runs.
- `total_sessions` counts eligible unique running activities.
- `personal_sessions` counts `PERSONAL` activities.
- `club_sessions` counts activities associated with a DJV event and classified `CLUB`.
- `club_participation` must never include personal runs.
- Cancelled events do not receive new club associations.
- Define whether a member's inactive status affects historical rankings; do not delete historical records when a member becomes inactive.

## 5. Pace calculation
For distance in metres and moving time in seconds:

`pace_seconds_per_km = moving_time_seconds / (distance_meters / 1000)`

If distance is zero/missing or moving time is invalid, pace is null.

Aggregate pace must be:

`sum(eligible_moving_time_seconds) / (sum(eligible_distance_meters) / 1000)`

Do not average formatted pace strings or average individual paces without distance weighting.

For fair pace rankings:
- Define minimum eligible activity count.
- Define distance categories or comparable distance bands.
- Exclude invalid or incomplete records.
- Document tie-breaking rules.

## 6. Duplicate detection
Use multiple signals:
- Member ID.
- Activity timestamp/date.
- Distance.
- Moving time.
- Activity title/type where available.
- Source screenshot fingerprint as an additional, not sole, signal.

If a likely duplicate is found, do not silently create a second activity. Surface the conflict for administrator review.

## 7. Corrections and audit
Administrators can correct member, activity values, classification and event association. Recalculate affected statistics after changes. Record who changed what and when for important corrections.

## 8. Missing or uncertain OCR data
Never invent values. Keep uncertain values null and route the record to an exception state. Do not silently treat missing date/time as a personal run if that could incorrectly affect club classification.
