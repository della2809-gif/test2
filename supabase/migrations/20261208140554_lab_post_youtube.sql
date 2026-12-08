begin;
set local lock_timeout = '5s';

alter table public.lab_posts add column youtube_id text
  check (youtube_id ~ '^[A-Za-z0-9_-]{11}$');
grant insert (youtube_id), update (youtube_id) on public.lab_posts to authenticated;

notify pgrst, 'reload schema';
commit;
