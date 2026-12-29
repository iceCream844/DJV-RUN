create or replace function public.get_event_participant_names(p_event_id uuid)
returns table(full_name text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  if not exists (select 1 from public.events where id = p_event_id and status = 'UPCOMING') then
    return;
  end if;

  return query
  select m.full_name
  from public.event_registrations er
  join public.members m on m.id = er.member_id
  where er.event_id = p_event_id
    and er.status = 'REGISTERED'
    and m.status = 'ACTIVE'
  order by er.created_at, m.full_name;
end;
$$;

revoke all on function public.get_event_participant_names(uuid) from public;
grant execute on function public.get_event_participant_names(uuid) to authenticated;
