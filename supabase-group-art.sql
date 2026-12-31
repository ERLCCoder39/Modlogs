-- Private images owned by the signed-in workspace account.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('modlogs-art', 'modlogs-art', false, 5242880, array['image/webp','image/png','image/jpeg'])
on conflict (id) do nothing;

create policy "ModLogs read own artwork" on storage.objects for select to authenticated
using (bucket_id = 'modlogs-art' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ModLogs add own artwork" on storage.objects for insert to authenticated
with check (bucket_id = 'modlogs-art' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ModLogs update own artwork" on storage.objects for update to authenticated
using (bucket_id = 'modlogs-art' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'modlogs-art' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ModLogs remove own artwork" on storage.objects for delete to authenticated
using (bucket_id = 'modlogs-art' and (storage.foldername(name))[1] = (select auth.uid())::text);
commit;
