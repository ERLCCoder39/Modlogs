-- Run as project owner in SQL Editor, never from a browser.
begin;
create schema if not exists modlogs_private;
revoke all on schema modlogs_private from public, anon, authenticated;

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace_data jsonb not null check (
    jsonb_typeof(workspace_data -> 'groups') is not distinct from 'object'
    and workspace_data -> 'groups' <> '{}'::jsonb
    and workspace_data::text !~* '"(data:image/|blob:https?://|blob:null/|iVBORw0KGgo[A-Za-z0-9+/]{32}|/9j/[A-Za-z0-9+/]{32}|UklGR[A-Za-z0-9+/]{6}XRUJQ)'
  ),
  schema_version integer not null default 1 check (schema_version = 1),
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists modlogs_private.workspace_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  legacy_data jsonb not null,
  backed_up_at timestamptz not null default now()
);
alter table modlogs_private.workspace_backups enable row level security;
revoke all on modlogs_private.workspace_backups from public, anon, authenticated;
alter table public.user_workspaces enable row level security;
revoke all on public.user_workspaces from public, anon, authenticated;
grant select, insert (user_id, workspace_data), update (workspace_data)
  on public.user_workspaces to authenticated;

drop policy if exists workspace_owner on public.user_workspaces;
create policy workspace_owner on public.user_workspaces for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function modlogs_private.bump_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists workspace_revision on public.user_workspaces;
create trigger workspace_revision before update on public.user_workspaces
  for each row execute function modlogs_private.bump_revision();

-- Reject legacy clients rather than acknowledging a write that won't persist.
create or replace function modlogs_private.reject_legacy()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.raw_user_meta_data ? 'modlogsWorkspace' then
    if tg_op = 'INSERT' or (new.raw_user_meta_data -> 'modlogsWorkspace')
        is distinct from (old.raw_user_meta_data -> 'modlogsWorkspace') then
      raise exception 'Refresh ModLogs before saving this workspace';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists modlogs_block_legacy on auth.users;
create trigger modlogs_block_legacy before insert or update of raw_user_meta_data on auth.users
  for each row execute function modlogs_private.reject_legacy();
revoke all on function modlogs_private.reject_legacy(), modlogs_private.bump_revision() from public;

-- Lock matching accounts until backup, copy, verification and cleanup commit.
-- A differing existing row is never overwritten or assumed equivalent.
do $$
declare u record; stored jsonb; pending integer := 0;
begin
  for u in select id, raw_user_meta_data -> 'modlogsWorkspace' as legacy
    from auth.users where raw_user_meta_data ? 'modlogsWorkspace' order by id for update
  loop
    begin
      insert into modlogs_private.workspace_backups(user_id,legacy_data)
        values(u.id,u.legacy) on conflict(user_id) do nothing;
      if not exists(select from modlogs_private.workspace_backups
                    where user_id=u.id and legacy_data=u.legacy) then
        raise exception 'Backup mismatch';
      end if;
      insert into public.user_workspaces(user_id,workspace_data)
        values(u.id,u.legacy) on conflict(user_id) do nothing;
      select workspace_data into strict stored from public.user_workspaces
        where user_id=u.id for update;
      if stored = u.legacy then
        update auth.users set raw_user_meta_data=raw_user_meta_data-'modlogsWorkspace'
          where id=u.id and raw_user_meta_data->'modlogsWorkspace'=stored;
      else
        pending := pending+1;
      end if;
    exception when check_violation then
      -- Invalid or embedded media stays untouched in Auth for manual review.
      pending := pending+1;
    end;
  end loop;
  raise notice 'Workspaces requiring owner review: %', pending;
end $$;
notify pgrst, 'reload schema';
commit;

select count(*) as remaining_legacy_accounts from auth.users
 where raw_user_meta_data ? 'modlogsWorkspace';
