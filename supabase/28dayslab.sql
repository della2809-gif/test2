begin;

create table public.lab_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.lab_menu (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 60),
  section text not null check (section in ('articles','challenges','store','notes')),
  position integer not null default 100 check (position between 0 and 999),
  visible boolean not null default true
);
insert into public.lab_menu (label, section, position) values
  ('아티클','articles',10), ('챌린지','challenges',20), ('스토어','store',30), ('마이노트','notes',40);

create table public.lab_posts (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('articles','challenges','store')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 24000),
  checkout_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check (
    (section <> 'store' and checkout_url is null) or
    (section = 'store' and checkout_url is not null and char_length(checkout_url) <= 2048
      and checkout_url ~ '^https://([a-z0-9-]+\.)*usana\.com([/?#]|$)')
  )
);
create index on public.lab_posts (section, created_at desc) where published;

create table public.lab_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.lab_notes (user_id, created_at desc);

alter table public.lab_admins enable row level security;
alter table public.lab_menu enable row level security;
alter table public.lab_posts enable row level security;
alter table public.lab_notes enable row level security;

revoke all on public.lab_admins, public.lab_menu, public.lab_posts, public.lab_notes from public, anon, authenticated;
grant select on public.lab_admins, public.lab_notes to authenticated;
grant insert (body), update (body), delete on public.lab_notes to authenticated;
grant select on public.lab_menu, public.lab_posts to anon, authenticated;
grant insert (label, section, position, visible), update (label, section, position, visible) on public.lab_menu to authenticated;
grant insert (section, title, body, checkout_url, published), update (section, title, body, checkout_url, published) on public.lab_posts to authenticated;

create policy "Read own administrator assignment" on public.lab_admins
  for select to authenticated using (
    user_id=(select auth.uid()) and
    coalesce((select auth.jwt() -> 'amr') @> '[{"method":"password"}]'::jsonb, false)
  );
create policy "Read visible menus" on public.lab_menu for select to anon, authenticated using (visible);
create policy "Read published posts" on public.lab_posts for select to anon, authenticated using (published);

create policy "Administrators manage menu" on public.lab_menu for all to authenticated
  using (exists (select 1 from public.lab_admins where user_id=(select auth.uid())))
  with check (exists (select 1 from public.lab_admins where user_id=(select auth.uid())));
create policy "Administrators manage posts" on public.lab_posts for all to authenticated
  using (exists (select 1 from public.lab_admins where user_id=(select auth.uid())))
  with check (exists (select 1 from public.lab_admins where user_id=(select auth.uid())));
create policy "Members manage their own notes" on public.lab_notes for all to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

commit;
