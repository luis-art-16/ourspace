create table if not exists public.workspace_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null default 'Nota sem título',
  content text not null default '',
  color text not null default '#F6EBCB',
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspace_notes enable row level security;

create policy "Workspace members can read notes"
on public.workspace_notes for select to authenticated
using (public.is_workspace_member(workspace_id));

create policy "Workspace members can create notes"
on public.workspace_notes for insert to authenticated
with check (
  public.is_workspace_member(workspace_id)
  and created_by = auth.uid()
);

create policy "Workspace members can update notes"
on public.workspace_notes for update to authenticated
using (public.is_workspace_member(workspace_id))
with check (public.is_workspace_member(workspace_id));

create policy "Workspace members can delete notes"
on public.workspace_notes for delete to authenticated
using (public.is_workspace_member(workspace_id));

grant select, insert, update, delete on public.workspace_notes to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'workspace_notes'
  ) then
    alter publication supabase_realtime add table public.workspace_notes;
  end if;
end $$;
