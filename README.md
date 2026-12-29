# DJV Run Club Management System

An internal, admin-operated web application for managing DJV Run Club membership, events, running activities, statistics and leaderboards.

## Product principles
- Members do not have application accounts.
- The administrator manages membership and events.
- Registration PDFs are extracted and reviewed before member creation.
- Members upload Strava activity screenshots from the normal member page; no Strava API or OAuth is used.
- Browser-based processing is preferred to avoid a dedicated OCR server.
- Running records are automatically classified as personal or club activities when the evidence is sufficiently clear.
- Dashboard statistics are derived from database records, never hardcoded.

## Technology
- React JavaScript + Vite
- Supabase PostgreSQL, Auth and Storage
- Vercel hosting
- PDF.js and pdf-lib for PDF extraction
- Tesseract.js for browser OCR

See `AGENTS.md` and the `docs/` directory before implementation.

## Local development

1. Install the supported Node.js LTS version.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local` and populate the required public Supabase project values.
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Run available checks:

   ```bash
   npm run lint
   npm test
   npm run build
   ```

The exact scripts depend on the existing `package.json`. Do not claim a command is available until it has been confirmed.

The first version includes a family-use member dashboard at `/` with email-only convenience entry, an administrator
sign-in at `/admin`, Supabase Auth and the initial database/storage migration. The email entry is not identity
verification and is intentionally limited to this in-house prototype. Member, event, OCR and activity workflows are
The admin dashboard includes browser-side registration PDF import (native text/form extraction first, Tesseract OCR fallback) and review-before-save member creation. Members upload Strava screenshots from `/`; the browser rejects non-running activities such as `Ride`, and a constrained Supabase RPC stores valid runs and matches them to an event time window. Admins can directly correct records through Supabase tools. Anonymous Auth must be enabled for the member upload session. After creating the first Supabase Auth user, insert that user's UUID into
`public.admin_users` before using the protected admin data tables.

## Environment variables

Typical frontend variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Only public project URL and anon/publishable key belong in frontend variables. Never use a service-role key in the browser.

## Supabase setup
- Apply migrations in `supabase/migrations/` in order.
- Configure the administrator account through Supabase Auth.
- Configure private storage buckets and policies as documented in `docs/SECURITY.md`.
- Confirm RLS policies before deploying.

## Deployment
Deploy the Vite application to Vercel and configure the same public environment variables in the Vercel project settings. Configure SPA fallback routing if the application uses client-side routes.

Free-tier availability, quotas, inactivity rules and provider terms can change. Check current provider documentation before relying on a free tier for production.

## Documentation
- `docs/PRODUCT_REQUIREMENTS.md` — scope and functional requirements
- `docs/BUSINESS_RULES.md` — classification, statistics and edge cases
- `docs/ARCHITECTURE.md` — application architecture and data flow
- `docs/DATA_MODEL.md` — relational data model
- `docs/OCR_PIPELINE.md` — PDF and image processing
- `docs/SECURITY.md` — authentication, RLS, storage and privacy
- `docs/TESTING.md` — test strategy and acceptance criteria
- `docs/DEPLOYMENT.md` — deployment and operations
- `docs/CODEX_WORKFLOW.md` — implementation workflow and handover rules

## Important limitation
OCR output is not guaranteed to be correct. Registration extraction requires administrator review. Running activity processing should automatically save reliable records, while ambiguous cases must be placed in an exception queue instead of silently assigning incorrect data.
