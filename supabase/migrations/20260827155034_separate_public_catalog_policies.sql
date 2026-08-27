drop policy "Published spaces are publicly readable" on public.spaces;

create policy "Published spaces are anonymously readable"
on public.spaces
for select
to anon
using (status = 'published');

create policy "Published spaces and admin catalogue are authenticated readable"
on public.spaces
for select
to authenticated
using (
  status = 'published'
  or exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

drop policy "Published space media is publicly readable" on public.space_media;

create policy "Published space media is anonymously readable"
on public.space_media
for select
to anon
using (
  exists (
    select 1
    from public.spaces
    where spaces.id = space_media.space_id
      and spaces.status = 'published'
  )
);

create policy "Published space media and admin media are authenticated readable"
on public.space_media
for select
to authenticated
using (
  exists (
    select 1
    from public.spaces
    where spaces.id = space_media.space_id
  )
);
