create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  status text not null default 'REGISTERED' check (status in ('REGISTERED', 'CANCELLED')),
  created_at timestamptz not null default now(),
  unique (event_id, member_id)
);

alter table public.event_registrations enable row level security;
create policy "admins manage event registrations" on public.event_registrations for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.register_member_for_event(p_email text, p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_registration_id uuid;
begin
  select id into v_member_id from public.members where lower(email) = lower(trim(p_email)) and status = 'ACTIVE' limit 1;
  if v_member_id is null then raise exception 'No active member found for this email'; end if;
  if not exists (select 1 from public.events where id = p_event_id and status = 'UPCOMING') then raise exception 'This event is not available for registration'; end if;
  insert into public.event_registrations (event_id, member_id, status)
  values (p_event_id, v_member_id, 'REGISTERED')
  on conflict (event_id, member_id) do update set status = 'REGISTERED'
  returning id into v_registration_id;
  return jsonb_build_object('registration_id', v_registration_id);
end;
$$;

revoke all on function public.register_member_for_event(text, uuid) from public;
grant execute on function public.register_member_for_event(text, uuid) to authenticated;
