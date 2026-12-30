create table if not exists public.modlogs_bug_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  report text not null check (char_length(report) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.modlogs_bug_reports enable row level security;

grant insert on public.modlogs_bug_reports to anon, authenticated;
grant select, delete on public.modlogs_bug_reports to authenticated;

create policy "visitors can submit bug reports"
on public.modlogs_bug_reports for insert to anon, authenticated
with check (reporter_id is null or auth.uid() = reporter_id);

create policy "signed in users can read bug reports"
on public.modlogs_bug_reports for select to authenticated
using (auth.uid() = 'e6f4e6c9-571a-4d60-a312-d6d634ea0afa'::uuid);

create policy "signed in users can delete bug reports"
on public.modlogs_bug_reports for delete to authenticated
using (auth.uid() = 'e6f4e6c9-571a-4d60-a312-d6d634ea0afa'::uuid);
