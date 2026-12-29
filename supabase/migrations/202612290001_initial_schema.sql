create extension if not exists pgcrypto;

create table public.members (
  id uuid primary key default gen_random_uuid(), full_name text not null, email text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
  strava_athlete_name text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index members_email_unique on public.members (lower(email)) where email is not null;

create table public.events (
  id uuid primary key default gen_random_uuid(), name text not null, venue text not null, event_date date not null,
  start_time time not null, end_time time, matching_window_before_minutes integer not null default 60 check (matching_window_before_minutes >= 0),
  matching_window_after_minutes integer not null default 60 check (matching_window_after_minutes >= 0),
  expected_distance_meters integer check (expected_distance_meters is null or expected_distance_meters > 0),
  status text not null default 'UPCOMING' check (status in ('UPCOMING', 'COMPLETED', 'CANCELLED')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table public.running_activities (
  id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id), event_id uuid references public.events(id),
  classification text not null default 'PERSONAL' check (classification in ('PERSONAL', 'CLUB', 'NEEDS_REVIEW')),
  source_activity_type text not null, activity_title text, activity_started_at timestamptz,
  distance_meters integer check (distance_meters is null or distance_meters >= 0), moving_time_seconds integer check (moving_time_seconds is null or moving_time_seconds >= 0),
  pace_seconds_per_km integer check (pace_seconds_per_km is null or pace_seconds_per_km >= 0), screenshot_storage_path text,
  ocr_status text not null default 'PENDING', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table public.uploaded_documents (
  id uuid primary key default gen_random_uuid(), member_id uuid references public.members(id),
  document_type text not null check (document_type in ('REGISTRATION_PDF', 'STRAVA_SCREENSHOT')), storage_path text not null,
  original_filename text not null, mime_type text not null, file_size_bytes bigint not null check (file_size_bytes > 0),
  processing_status text not null default 'PENDING', created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(), actor_id uuid not null references auth.users(id), entity_type text not null,
  entity_id uuid, action text not null, changed_fields jsonb, created_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
create policy "admins can read their own admin record" on public.admin_users for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;

alter table public.members enable row level security;
alter table public.events enable row level security;
alter table public.running_activities enable row level security;
alter table public.uploaded_documents enable row level security;
alter table public.audit_log enable row level security;

create policy "admins manage members" on public.members for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage events" on public.events for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage activities" on public.running_activities for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage documents" on public.uploaded_documents for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read audit log" on public.audit_log for select to authenticated using ((select public.is_admin()));
create policy "admins write audit log" on public.audit_log for insert to authenticated with check ((select public.is_admin()) and actor_id = auth.uid());

insert into storage.buckets (id, name, public) values ('registration-documents', 'registration-documents', false), ('activity-screenshots', 'activity-screenshots', false) on conflict (id) do nothing;
create policy "admins read private club files" on storage.objects for select to authenticated using ((select public.is_admin()) and bucket_id in ('registration-documents', 'activity-screenshots'));
create policy "admins upload private club files" on storage.objects for insert to authenticated with check ((select public.is_admin()) and bucket_id in ('registration-documents', 'activity-screenshots'));
create policy "admins update private club files" on storage.objects for update to authenticated using ((select public.is_admin()) and bucket_id in ('registration-documents', 'activity-screenshots')) with check ((select public.is_admin()) and bucket_id in ('registration-documents', 'activity-screenshots'));
