begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lab-section-media', 'lab-section-media', true, 20971520,
  array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do nothing;

create table public.lab_section_media (
  section text primary key check (section in ('articles','challenges','store','notes')),
  object_path text not null check (object_path ~ '^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'),
  alt_text text not null default '' check (char_length(alt_text) <= 160)
);

alter table public.lab_section_media enable row level security;
revoke all on public.lab_section_media from public, anon, authenticated;
grant select on public.lab_section_media to anon, authenticated;
grant insert, update on public.lab_section_media to authenticated;

create policy "Read public section covers" on public.lab_section_media
  for select to anon, authenticated using (true);
create policy "Administrators add section covers" on public.lab_section_media
  for insert to authenticated with check (exists (select 1 from public.lab_admins where user_id=(select auth.uid())));
create policy "Administrators replace section covers" on public.lab_section_media
  for update to authenticated using (exists (select 1 from public.lab_admins where user_id=(select auth.uid())))
  with check (exists (select 1 from public.lab_admins where user_id=(select auth.uid())));
create policy "Administrators upload section covers" on storage.objects
  for insert to authenticated with check (
    bucket_id='lab-section-media' and name ~ '^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'
    and exists (select 1 from public.lab_admins where user_id=(select auth.uid()))
  );

commit;
