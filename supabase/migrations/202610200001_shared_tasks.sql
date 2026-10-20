
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id) on delete cascade,
  title text not null,
  time_label text not null default 'Sem data',
  done boolean not null default false,
  tag text,
  seed_key text,
  created_by uuid not null default auth.uid()
    references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, seed_key)
);

alter table public.tasks enable row level security;

create policy "Members can read tasks"
on public.tasks for select to authenticated
using (public.is_workspace_member(workspace_id));

create policy "Members can create tasks"
on public.tasks for insert to authenticated
with check (
  public.is_workspace_member(workspace_id)
  and created_by = auth.uid()
);

create policy "Members can update tasks"
on public.tasks for update to authenticated
using (public.is_workspace_member(workspace_id))
with check (public.is_workspace_member(workspace_id));

create policy "Members can delete tasks"
on public.tasks for delete to authenticated
using (public.is_workspace_member(workspace_id));

grant select, insert, update, delete
on public.tasks to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
