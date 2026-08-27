create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  access_type text not null,
  summary text not null,
  description text[] not null default '{}',
  capacity integer not null check (capacity > 0),
  minimum_hours integer not null default 1 check (minimum_hours > 0),
  price_per_hour numeric(12, 2) not null check (price_per_hour >= 0),
  location text not null,
  amenities text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'inactive')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spaces_slug_format_check check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint spaces_description_limit_check check (cardinality(description) <= 20),
  constraint spaces_amenities_limit_check check (cardinality(amenities) <= 30)
);

create table public.space_media (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  url text not null,
  alt_text text,
  position smallint not null,
  created_at timestamptz not null default now(),
  constraint space_media_position_check check (
    (media_type = 'image' and position between 0 and 14)
    or (media_type = 'video' and position between 0 and 1)
  ),
  constraint space_media_type_position_unique unique (space_id, media_type, position)
);

create index spaces_status_created_at_idx on public.spaces (status, created_at desc);
create index spaces_category_idx on public.spaces (category);
create index space_media_space_id_idx on public.space_media (space_id);

create function public.set_space_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger spaces_set_updated_at
before update on public.spaces
for each row execute function public.set_space_updated_at();

revoke all on function public.set_space_updated_at() from public;

alter table public.spaces enable row level security;
alter table public.space_media enable row level security;

revoke all on public.spaces, public.space_media from anon, authenticated;
grant select on public.spaces, public.space_media to anon, authenticated;
grant insert, update, delete on public.spaces, public.space_media to authenticated;

create policy "Published spaces are publicly readable"
on public.spaces for select
to anon, authenticated
using (
  status = 'published'
  or exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can insert spaces"
on public.spaces for insert
to authenticated
with check (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update spaces"
on public.spaces for update
to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
)
with check (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can delete spaces"
on public.spaces for delete
to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Published space media is publicly readable"
on public.space_media for select
to anon, authenticated
using (
  exists (
    select 1 from public.spaces
    where spaces.id = space_media.space_id
      and (
        spaces.status = 'published'
        or exists (
          select 1 from public.admin_profiles
          where admin_profiles.id = (select auth.uid())
            and admin_profiles.role in ('admin', 'owner')
        )
      )
  )
);

create policy "Administrators can insert space media"
on public.space_media for insert
to authenticated
with check (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update space media"
on public.space_media for update
to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
)
with check (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can delete space media"
on public.space_media for delete
to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);
