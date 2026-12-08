begin;
set local lock_timeout = '5s';

create policy "Visitors read images embedded in published Lab posts" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'lab-post-images'
    and storage.allow_any_operation(array['object.get_authenticated_info', 'object.get_authenticated'])
    and exists (
      select 1 from public.lab_posts p
      where p.published
        and (p.section in ('articles', 'challenges') or
          (p.section = 'store' and p.routine_slug in ('sleep', 'meal', 'gut', 'rest')))
        and strpos(p.body, '[[사진:' || storage.objects.name || '|') > 0
        and exists (
          select 1 from regexp_matches(replace(p.body, chr(13), ''),
            $pattern$(?n)^\[\[사진:([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp))\|[^]\n]{0,160}\]\]$$pattern$, 'g') as image(match)
          where image.match[1] = storage.objects.name
        )
    )
  );
commit;
