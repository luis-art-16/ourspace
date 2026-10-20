-- Private image storage for OurSpace page covers.
-- Images are shared only with authenticated members of the owning workspace.

alter table public.pages add column if not exists cover_image_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('page-covers', 'page-covers', false, 8388608, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = false, file_size_limit = 8388608, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Workspace members can view page covers" on storage.objects;
create policy "Workspace members can view page covers" on storage.objects for select to authenticated using (bucket_id = 'page-covers' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "Workspace members can upload page covers" on storage.objects;
create policy "Workspace members can upload page covers" on storage.objects for insert to authenticated with check (bucket_id = 'page-covers' and public.is_workspace_member(((storage.foldername(name))[1])::uuid) and (storage.foldername(name))[2] is not null);
drop policy if exists "Workspace members can update page covers" on storage.objects;
create policy "Workspace members can update page covers" on storage.objects for update to authenticated using (bucket_id = 'page-covers' and public.is_workspace_member(((storage.foldername(name))[1])::uuid)) with check (bucket_id = 'page-covers' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "Workspace members can delete page covers" on storage.objects;
create policy "Workspace members can delete page covers" on storage.objects for delete to authenticated using (bucket_id = 'page-covers' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
