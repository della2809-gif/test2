begin;
set local lock_timeout = '5s';

alter table public.lab_posts
  add column image_path text check (image_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'),
  add column image_alt text not null default '' check (char_length(image_alt) <= 160),
  add constraint lab_posts_image_alt_requires_image check (image_path is not null or image_alt = '');
create index lab_posts_image_published on public.lab_posts (image_path) where published and image_path is not null;
grant insert (image_path, image_alt), update (image_path, image_alt) on public.lab_posts to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lab-post-images', 'lab-post-images', false, 4194304, array['image/jpeg','image/png','image/webp']);

create policy "Lab administrators upload post images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'lab-post-images'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
    and exists (select 1 from public.lab_admins where user_id = (select auth.uid()))
  );
create policy "Lab administrators read their editorial image bucket" on storage.objects
  for select to authenticated using (
    bucket_id = 'lab-post-images'
    and exists (select 1 from public.lab_admins where user_id = (select auth.uid()))
  );
create policy "Visitors read only published Lab post images" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'lab-post-images'
    and storage.allow_any_operation(array['object.get_authenticated_info', 'object.get_authenticated'])
    and exists (select 1 from public.lab_posts p where p.published and p.image_path = storage.objects.name)
  );
notify pgrst, 'reload schema';
commit;
