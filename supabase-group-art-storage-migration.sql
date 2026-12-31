-- ModLogs artwork storage repair.
-- Run this migration in the Supabase SQL editor as the project owner.
-- It keeps the bucket private and restricts every object to its owner's UUID folder.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('modlogs-art', 'modlogs-art', false, 5242880,
        array['image/webp','image/png','image/jpeg'])
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ModLogs read own artwork" on storage.objects;
drop policy if exists "ModLogs add own artwork" on storage.objects;
drop policy if exists "ModLogs update own artwork" on storage.objects;
drop policy if exists "ModLogs remove own artwork" on storage.objects;

create policy "ModLogs read own artwork" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'modlogs-art'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "ModLogs add own artwork" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'modlogs-art'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "ModLogs update own artwork" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'modlogs-art'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'modlogs-art'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "ModLogs remove own artwork" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'modlogs-art'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- A broader permissive policy on another bucket must not grant access here.
drop policy if exists "ModLogs private folder guard" on storage.objects;
create policy "ModLogs private folder guard" on storage.objects as restrictive
  for all to anon, authenticated
  using (bucket_id <> 'modlogs-art' or (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id <> 'modlogs-art' or (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
