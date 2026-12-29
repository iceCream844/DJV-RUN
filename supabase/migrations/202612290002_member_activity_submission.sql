create or replace function public.submit_member_activity(
  p_email text,
  p_source_activity_type text,
  p_activity_title text,
  p_activity_started_at timestamptz,
  p_distance_meters integer,
  p_moving_time_seconds integer,
  p_pace_seconds_per_km integer,
  p_screenshot_storage_path text,
  p_original_filename text,
  p_mime_type text,
  p_file_size_bytes bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_event_id uuid;
  v_activity_id uuid;
begin
  if lower(trim(coalesce(p_source_activity_type, ''))) <> 'run' then
    raise exception 'Only running activities can be submitted';
  end if;

  select id into v_member_id
  from public.members
  where lower(email) = lower(trim(p_email)) and status = 'ACTIVE'
  limit 1;

  if v_member_id is null then
    raise exception 'No active member found for this email';
  end if;

  select id into v_event_id
  from public.events
  where status <> 'CANCELLED'
    and p_activity_started_at >= ((event_date + start_time) at time zone 'Asia/Kuala_Lumpur') - (matching_window_before_minutes * interval '1 minute')
    and p_activity_started_at <= ((event_date + start_time) at time zone 'Asia/Kuala_Lumpur') + (matching_window_after_minutes * interval '1 minute')
  order by event_date, start_time
  limit 1;

  insert into public.running_activities (
    member_id, event_id, classification, source_activity_type, activity_title,
    activity_started_at, distance_meters, moving_time_seconds, pace_seconds_per_km,
    screenshot_storage_path, ocr_status
  ) values (
    v_member_id, v_event_id, case when v_event_id is null then 'PERSONAL' else 'CLUB' end,
    'RUN', nullif(p_activity_title, ''), p_activity_started_at, p_distance_meters,
    p_moving_time_seconds, p_pace_seconds_per_km, p_screenshot_storage_path, 'COMPLETED'
  ) returning id into v_activity_id;

  insert into public.uploaded_documents (
    member_id, document_type, storage_path, original_filename, mime_type,
    file_size_bytes, processing_status
  ) values (
    v_member_id, 'STRAVA_SCREENSHOT', p_screenshot_storage_path, p_original_filename,
    p_mime_type, p_file_size_bytes, 'COMPLETED'
  );

  return jsonb_build_object('activity_id', v_activity_id, 'classification', case when v_event_id is null then 'PERSONAL' else 'CLUB' end);
end;
$$;

revoke all on function public.submit_member_activity(text, text, text, timestamptz, integer, integer, integer, text, text, text, bigint) from public;
grant execute on function public.submit_member_activity(text, text, text, timestamptz, integer, integer, integer, text, text, text, bigint) to authenticated;

create policy "family members can upload activity screenshots" on storage.objects
for insert to authenticated
with check (bucket_id = 'activity-screenshots');
