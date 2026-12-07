-- Apply after 28dayslab.sql. Existing posts stay unassigned.
begin;
set local lock_timeout = '5s';

alter table public.lab_posts
  add column routine_slug text,
  add constraint lab_posts_store_routine_slug_check check (
    routine_slug is null or (section = 'store' and routine_slug in ('sleep', 'meal', 'gut', 'rest'))
  );

create unique index lab_posts_one_published_per_routine
  on public.lab_posts (routine_slug)
  where section = 'store' and published and routine_slug is not null;

-- Existing row policies still restrict all writes to administrators.
grant insert (routine_slug), update (routine_slug) on public.lab_posts to authenticated;

commit;
