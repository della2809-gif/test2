begin;

create table public.wellset_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  birth_date date not null check (birth_date >= date '1900-01-01' and birth_date <= (now() at time zone 'Asia/Seoul')::date),
  created_at timestamptz not null default now()
);

alter table public.wellset_profiles enable row level security;
revoke all on public.wellset_profiles from anon, authenticated;
grant select, insert on public.wellset_profiles to authenticated;

create policy "Read own Wellset profile" on public.wellset_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own Wellset profile" on public.wellset_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);

commit;
