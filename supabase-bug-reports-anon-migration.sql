-- Run once after the original bug reports table was created.
-- Visitors may submit reports, while only the developer account can read or delete them.
alter table public.modlogs_bug_reports alter column reporter_id drop not null;
alter table public.modlogs_bug_reports drop constraint if exists modlogs_bug_reports_reporter_id_fkey;
alter table public.modlogs_bug_reports add constraint modlogs_bug_reports_reporter_id_fkey foreign key (reporter_id) references auth.users(id) on delete set null;

drop policy if exists "signed in users can submit bug reports" on public.modlogs_bug_reports;
drop policy if exists "visitors can submit bug reports" on public.modlogs_bug_reports;
create policy "visitors can submit bug reports"
on public.modlogs_bug_reports for insert to anon, authenticated
with check (reporter_id is null or auth.uid() = reporter_id);

grant insert on public.modlogs_bug_reports to anon, authenticated;
grant select, delete on public.modlogs_bug_reports to authenticated;
