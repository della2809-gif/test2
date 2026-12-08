-- Apply after 28dayslab.sql. No user or note records are changed.
begin;
set local lock_timeout = '5s';

create schema lab_member_private;
revoke all on schema lab_member_private from public, anon, authenticated;
grant usage on schema lab_member_private to authenticated;

-- Lab's Auth project is dedicated to 28DaysLab. Auth tables remain unexposed.
create function lab_member_private.list_members(
  before_joined_at timestamptz,
  before_member_id uuid
)
returns table (member_id uuid, joined_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null
    or not coalesce((auth.jwt() -> 'amr') @> '[{"method":"password"}]'::jsonb, false)
    or not exists (select 1 from public.lab_admins a where a.user_id = caller)
  then
    raise exception 'Administrator authorization required' using errcode = '42501';
  end if;
  if (before_joined_at is null) <> (before_member_id is null) then
    raise exception 'Incomplete member-list cursor' using errcode = '22023';
  end if;

  return query
  select u.id, u.created_at
  from auth.users u
  where u.created_at is not null
    and u.deleted_at is null
    and u.is_anonymous is false
    and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'kakao')
    and not exists (select 1 from public.lab_admins a where a.user_id = u.id)
    and (before_joined_at is null or (u.created_at, u.id) < (before_joined_at, before_member_id))
  order by u.created_at desc, u.id desc
  limit 51;
end;
$$;
revoke all on function lab_member_private.list_members(timestamptz, uuid) from public, anon, authenticated, service_role;
grant execute on function lab_member_private.list_members(timestamptz, uuid) to authenticated;

-- Only this unprivileged entry point is exposed in the API schema.
create function public.lab_list_members(
  before_joined_at timestamptz default null,
  before_member_id uuid default null
)
returns table (member_id uuid, joined_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.member_id, m.joined_at
  from lab_member_private.list_members(before_joined_at, before_member_id) m
  order by m.joined_at desc, m.member_id desc;
$$;
revoke all on function public.lab_list_members(timestamptz, uuid) from public, anon, authenticated, service_role;
grant execute on function public.lab_list_members(timestamptz, uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
