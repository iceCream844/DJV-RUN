# AGENTS.md — DJV Run Club

## 1. Project identity
DJV Run Club is an internal, admin-operated running-club management system. It manages membership, events, uploaded Strava activity screenshots, running statistics and leaderboards.

The product goal is to encourage consistent running while keeping administration and recurring infrastructure costs low.

## 2. Source of truth and working rules
- Inspect the existing repository before changing anything.
- Read this file and the relevant documents in `docs/` before implementing a feature.
- Treat `docs/PRODUCT_REQUIREMENTS.md`, `docs/BUSINESS_RULES.md` and `docs/DATA_MODEL.md` as the product and domain references.
- If code and documentation conflict, do not silently choose. Identify the conflict, explain the impact and propose the smallest safe resolution.
- Preserve working functionality. Prefer incremental changes over rewrites.
- Do not invent requirements, data, API behaviour or successful test results.
- Keep the application runnable after each meaningful change.
- Update documentation when implementation decisions or behaviour change.

## 3. Mandatory technology constraints
- Frontend: React JavaScript (ES6+), Vite and JSX.
- Styling: use the existing styling system; Tailwind CSS is preferred if the project is not already using another consistent system.
- Database and managed backend: Supabase PostgreSQL, Supabase Auth and Supabase Storage.
- Hosting target: Vercel for the frontend.
- PDF text extraction: PDF.js.
- PDF form-field extraction: pdf-lib when applicable.
- Browser OCR: Tesseract.js, preferably using a Web Worker.
- Use JavaScript only.

### Strict prohibitions
- Never introduce TypeScript or TSX.
- Do not add a Spring Boot, Java, Python/FastAPI or other separately hosted backend for the MVP.
- Do not introduce a dedicated OCR server.
- Do not integrate Strava OAuth, Strava API or Apple Health.
- Do not make a paid AI/vision API mandatory.
- Do not add Redis, Kubernetes, microservices or infrastructure without a documented need.
- Do not put secrets, Supabase service-role keys or privileged credentials in browser code.

Browser-based PDF and image processing is the default. The administrator's computer does not need to remain online after processing and saving have completed.

## 4. Product operating model
- The initial product has one or a small number of administrator accounts, not member accounts.
- Members do not log in.
- The administrator uploads registration documents and Strava screenshots.
- New member registrations require administrator review and approval.
- Running activities are automatically processed and saved when extraction and identification are sufficiently reliable.
- Routine administrator approval of every running activity is not required.
- Ambiguous extraction, member matching or event classification must be surfaced as an exception rather than silently guessed.
- Administrators may directly correct records through the application. Important corrections must be auditable.

## 5. Engineering principles
- Keep business logic out of React presentation components.
- Use focused modules and services with clear responsibilities.
- Validate data at boundaries: file upload, extraction, parsing and database persistence.
- Use database constraints for integrity; frontend validation alone is insufficient.
- Use parameterised Supabase queries and least-privilege access.
- Use explicit status values and documented state transitions.
- Handle loading, empty, error and retry states.
- Use accessible controls, labels and keyboard navigation.
- Keep mobile Safari and desktop browsers in scope.
- Avoid unnecessary dependencies and oversized bundles.
- Use environment variables for configuration and document required variables in `.env.example`.

## 6. Data and database safety
- Never destroy, reset or overwrite existing user data.
- Inspect the current Supabase schema and migration history before schema changes.
- Add new, ordered migrations; do not rewrite an already-applied migration.
- Use UUID primary keys unless an existing schema requires otherwise.
- Store distance in metres, time in seconds and pace in seconds per kilometre.
- Store timestamps consistently and apply `Asia/Kuala_Lumpur` for event matching and display.
- Add unique constraints and indexes where justified.
- Use private storage buckets for registration PDFs and activity screenshots.
- Apply Supabase Row Level Security to every exposed table and storage bucket.
- Do not expose medical information or emergency contacts in general dashboard or leaderboard views.

## 7. OCR and extraction rules
- Try native PDF text and form-field extraction before OCR.
- Use OCR only for scanned/image-based content or missing text.
- Tesseract.js recognises text; it does not understand field meaning. Implement and test a separate parser/normalisation layer.
- Never invent a value when OCR is unclear. Return null/unknown and flag the field.
- Preserve raw OCR text and extraction metadata where useful for troubleshooting, without logging sensitive data unnecessarily.
- Show a review-and-approval step for registration extraction.
- Do not require routine review for every running activity, but provide exception handling and correction tools.
- Validate activity type; non-running activities must not affect running statistics.
- Detect duplicate activities using multiple attributes; do not rely only on file hashes.

## 8. Testing and quality
- Add tests for business rules and calculation utilities.
- Test PDF text extraction, form fields and scanned-document fallback.
- Test Strava screenshot parsing against representative fixtures with known expected values.
- Test duplicate detection, member matching and event classification edge cases.
- Test RLS and storage access policies.
- Run lint, tests and production build when available.
- Report exactly what was run and whether it passed. Never claim tests passed if they were not run.

## 9. Codex workflow
For each task:
1. Inspect relevant files and current implementation.
2. Summarise the intended change and any assumptions.
3. Identify affected modules, schema and security implications.
4. Implement the smallest complete solution.
5. Add or update tests.
6. Run relevant checks.
7. Update relevant documentation.
8. Report files changed, migrations, tests, limitations and follow-up work.

Do not stop at a plan when implementation is requested. Conversely, do not start broad implementation when the user asks only for analysis or planning.

## 10. Definition of done
A feature is not done merely because the UI renders. It must have working data flow, validation, error handling, security, tests appropriate to its risk, and updated documentation.
