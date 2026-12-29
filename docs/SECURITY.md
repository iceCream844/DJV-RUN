# Security and Privacy — DJV Run Club

## 1. Security objectives
Protect member personal information, emergency contacts, potentially sensitive medical information, registration documents, activity screenshots and administrator access.

## 2. Authentication
- Use Supabase Auth for administrator access.
- No member authentication in the MVP.
- Protect all administrative routes.
- Do not rely on frontend route guards alone.
- Enforce access at the database and storage layers.

## 3. Supabase Row Level Security
Enable RLS on all tables exposed through the Supabase API.

Policies must ensure:
- Unauthenticated users cannot read or modify private club data.
- Only authorised administrator identities can perform permitted operations.
- Storage access is similarly restricted.
- No policy grants broad public read access to member or activity records.

Test policies using authenticated and unauthenticated contexts. Do not assume a hidden UI control is a security boundary.

## 4. Secrets
- Frontend may contain only the Supabase project URL and anon/publishable key.
- Never expose service-role keys, database passwords or private API keys in Vite variables.
- Keep local secrets in ignored environment files.
- Provide `.env.example` with blank placeholders only.

## 5. File uploads
- Allow only expected PDF and image MIME types and extensions.
- Verify file signatures where practical; do not trust extension alone.
- Enforce sensible file-size and page/dimension limits.
- Generate storage object names.
- Use private buckets.
- Avoid rendering untrusted embedded content as HTML.
- Handle malformed files safely.

## 6. Personal data
The registration form includes personal details, emergency contact details and medical conditions/allergies. Restrict access to those fields to administrators who need them.

Do not display:
- Medical conditions.
- Allergies.
- Emergency contact names or phone numbers.
- Full date of birth.
on general leaderboards or broadly visible screens.

Collect and retain only information needed for the club's stated purposes. Provide a clear retention and deletion approach and review applicable Malaysian personal data protection obligations before production use. This document is engineering guidance, not legal advice.

## 7. Auditability
Record important changes to member status, activity metrics, activity classification and event association. Avoid putting sensitive raw values into general logs.

## 8. Operational safeguards
- Back up database data regularly using a process supported by the chosen plan.
- Test restoration periodically.
- Monitor storage and database quotas.
- Rotate credentials if exposed.
- Review Supabase and Vercel plan terms and limits before deployment.
