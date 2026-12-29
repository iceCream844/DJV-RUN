create or replace function public.get_member_profile_by_email(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  select full_name into v_full_name
  from public.members
  where lower(email) = lower(trim(p_email))
    and status = 'ACTIVE'
  limit 1;

  if v_full_name is null then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object('full_name', v_full_name);
end;
$$;

revoke all on function public.get_member_profile_by_email(text) from public;
grant execute on function public.get_member_profile_by_email(text) to authenticated;
