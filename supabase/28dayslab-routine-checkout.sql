-- Run in the dedicated 28dayslabs project's SQL Editor after 28dayslab.sql.
begin;

create table public.lab_routine_checkout (
  slug text primary key check (slug in ('sleep', 'meal', 'gut', 'rest')),
  checkout_url text check (
    char_length(checkout_url) <= 2048
    and checkout_url ~ '^https://([a-z0-9-]+\.)*usana\.com([/?#]|$)'
  )
);

alter table public.lab_routine_checkout enable row level security;
revoke all on public.lab_routine_checkout from public, anon, authenticated;
grant select on public.lab_routine_checkout to anon, authenticated;
grant insert, update on public.lab_routine_checkout to authenticated;

create policy "Read program checkout links" on public.lab_routine_checkout
  for select to anon, authenticated using (true);
create policy "Administrators add program checkout links" on public.lab_routine_checkout
  for insert to authenticated with check (exists (select 1 from public.lab_admins where user_id = (select auth.uid())));
create policy "Administrators update program checkout links" on public.lab_routine_checkout
  for update to authenticated using (exists (select 1 from public.lab_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.lab_admins where user_id = (select auth.uid())));

commit;
