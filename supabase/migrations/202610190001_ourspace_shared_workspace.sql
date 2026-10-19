-- OURSPACE shared workspace: pages and shared notes
create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our little world',
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  parent_id uuid references public.pages(id) on delete set null,
  title text not null default 'New page',
  icon text not null default '✳',
  color text not null default '#E8E1F3',
  quote text not null default '',
  content text not null default '',
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  content text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.workspace_members m where m.workspace_id = target_workspace and m.user_id = auth.uid()); $$;

create or replace function public.create_workspace(p_name text, p_invite_code text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if length(trim(coalesce(p_invite_code,''))) < 8 then raise exception 'Invite code must have at least 8 characters'; end if;
  insert into public.workspaces(name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name),''),'Our little world'), upper(trim(p_invite_code)), auth.uid())
  returning id into new_id;
  insert into public.workspace_members(workspace_id,user_id,role) values(new_id,auth.uid(),'owner');
  insert into public.shared_notes(workspace_id,content,updated_by) values(new_id,'',auth.uid());
  return new_id;
end; $$;

create or replace function public.join_workspace(p_invite_code text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare found_id uuid;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  select id into found_id from public.workspaces where invite_code = upper(trim(p_invite_code));
  if found_id is null then raise exception 'Invite code not found'; end if;
  insert into public.workspace_members(workspace_id,user_id,role) values(found_id,auth.uid(),'member') on conflict do nothing;
  insert into public.shared_notes(workspace_id,content,updated_by) values(found_id,'',auth.uid()) on conflict (workspace_id) do nothing;
  return found_id;
end; $$;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.pages enable row level security;
alter table public.shared_notes enable row level security;

drop policy if exists "members can read their workspace" on public.workspaces;
create policy "members can read their workspace" on public.workspaces for select to authenticated using (public.is_workspace_member(id));
drop policy if exists "members can read membership list" on public.workspace_members;
create policy "members can read membership list" on public.workspace_members for select to authenticated using (public.is_workspace_member(workspace_id));
drop policy if exists "members can read pages" on public.pages;
create policy "members can read pages" on public.pages for select to authenticated using (public.is_workspace_member(workspace_id));
drop policy if exists "members can create pages" on public.pages;
create policy "members can create pages" on public.pages for insert to authenticated with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
drop policy if exists "members can edit pages" on public.pages;
create policy "members can edit pages" on public.pages for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "members can delete pages" on public.pages;
create policy "members can delete pages" on public.pages for delete to authenticated using (public.is_workspace_member(workspace_id));
drop policy if exists "members can read shared notes" on public.shared_notes;
create policy "members can read shared notes" on public.shared_notes for select to authenticated using (public.is_workspace_member(workspace_id));
drop policy if exists "members can edit shared notes" on public.shared_notes;
create policy "members can edit shared notes" on public.shared_notes for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));

grant select on public.workspaces, public.workspace_members, public.pages, public.shared_notes to authenticated;
grant insert, update, delete on public.pages to authenticated;
grant update on public.shared_notes to authenticated;
revoke all on function public.create_workspace(text,text) from public, anon;
revoke all on function public.join_workspace(text) from public, anon;
revoke all on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.create_workspace(text,text) to authenticated;
grant execute on function public.join_workspace(text) to authenticated;
grant execute on function public.is_workspace_member(uuid) to authenticated;

-- Enable realtime for live page/note updates (safe to run repeatedly).
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='pages') then alter publication supabase_realtime add table public.pages; end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='shared_notes') then alter publication supabase_realtime add table public.shared_notes; end if;
end $$;
