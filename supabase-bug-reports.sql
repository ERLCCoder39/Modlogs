create table if not exists public.modlogs_bug_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  report text not null check (char_length(report) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.modlogs_bug_reports enable row level security;

create policy "signed in users can submit bug reports"
on public.modlogs_bug_reports for insert to authenticated
with check (auth.uid() = reporter_id);

create policy "signed in users can read bug reports"
on public.modlogs_bug_reports for select to authenticated
using (true);

create policy "signed in users can delete bug reports"
on public.modlogs_bug_reports for delete to authenticated
using (true);
