alter table public.spaces
  add column maximum_hours integer not null default 8 check (maximum_hours > 0),
  add column lead_time_hours integer not null default 2 check (lead_time_hours >= 0),
  add column buffer_minutes integer not null default 30 check (buffer_minutes >= 0),
  add column availability jsonb not null default '{
    "Monday":{"enabled":true,"opensAt":"09:00","closesAt":"18:00"},
    "Tuesday":{"enabled":true,"opensAt":"09:00","closesAt":"18:00"},
    "Wednesday":{"enabled":true,"opensAt":"09:00","closesAt":"18:00"},
    "Thursday":{"enabled":true,"opensAt":"09:00","closesAt":"18:00"},
    "Friday":{"enabled":true,"opensAt":"09:00","closesAt":"18:00"},
    "Saturday":{"enabled":true,"opensAt":"09:00","closesAt":"16:00"},
    "Sunday":{"enabled":false,"opensAt":"09:00","closesAt":"18:00"}
  }'::jsonb,
  add constraint spaces_duration_range_check check (maximum_hours >= minimum_hours),
  add constraint spaces_availability_object_check check (jsonb_typeof(availability) = 'object');

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'space-videos',
  'space-videos',
  true,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Administrators can read space video objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'space-videos'
  and exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can upload space videos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'space-videos'
  and exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update space videos"
on storage.objects for update to authenticated
using (
  bucket_id = 'space-videos'
  and exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
)
with check (
  bucket_id = 'space-videos'
  and exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can delete space videos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'space-videos'
  and exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);
