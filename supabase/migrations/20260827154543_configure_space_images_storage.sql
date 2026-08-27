insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'space-images',
  'space-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Administrators can read space image objects"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'space-images'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can upload space images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'space-images'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update space images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'space-images'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
)
with check (
  bucket_id = 'space-images'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can delete space images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'space-images'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);
