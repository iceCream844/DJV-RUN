# Deployment and Operations — DJV Run Club

## 1. Target services
- Vercel: React/Vite frontend.
- Supabase: PostgreSQL, Auth and private Storage.
- Browser: PDF and image extraction.

No personal computer or dedicated OCR server needs to remain online after browser processing and persistence complete.

## 2. Supabase setup
1. Create a Supabase project.
2. Apply repository migrations in order.
3. Configure administrator authentication.
4. Create private storage buckets.
5. Apply and test RLS policies.
6. Record the project URL and anon/publishable key for frontend configuration.
7. Never place the service-role key in the frontend.

## 3. Environment variables
Create `.env.local` from `.env.example`.

Expected public variables may include:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Confirm actual variable names in the implementation. Do not commit populated environment files.

## 4. Vercel
1. Connect the repository.
2. Configure the Vite build command and output directory based on `package.json`.
3. Add public environment variables.
4. Configure SPA fallback routing if required.
5. Deploy a preview.
6. Test authentication, database policies, storage uploads and browser OCR.
7. Promote to production only after acceptance checks pass.

## 5. Free-tier considerations
Free plans have quotas, inactivity rules, usage restrictions and terms that can change. Verify current Vercel and Supabase documentation before deployment. Vercel Hobby eligibility may be restricted to personal, non-commercial use; confirm whether the club's use qualifies.

## 6. Backups and operations
- Establish a regular database export/backup process appropriate to the selected plan.
- Keep a copy of migration files in version control.
- Test recovery rather than assuming a backup is usable.
- Monitor database size, storage, bandwidth and function usage.
- Define a process for deleting member records and associated private files when appropriate.
- Do not promise zero cost forever.
