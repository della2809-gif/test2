begin;
set local lock_timeout = '5s';

create table public.lab_article_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.lab_posts(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index lab_bookmarks_member_order on public.lab_article_bookmarks (user_id, saved_at desc, post_id);
create index lab_bookmarks_post on public.lab_article_bookmarks (post_id);
alter table public.lab_article_bookmarks enable row level security;
revoke all on public.lab_article_bookmarks from public, anon, authenticated;
grant select, delete on public.lab_article_bookmarks to authenticated;
grant insert (user_id, post_id) on public.lab_article_bookmarks to authenticated;

create policy "Members read their article bookmarks" on public.lab_article_bookmarks
  for select to authenticated using (
    user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  );
create policy "Members save published articles to their own bookmarks" on public.lab_article_bookmarks
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (select 1 from public.lab_posts p where p.id = post_id and p.section = 'articles' and p.published)
  );
create policy "Members remove their article bookmarks" on public.lab_article_bookmarks
  for delete to authenticated using (
    user_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  );
notify pgrst, 'reload schema';
commit;
