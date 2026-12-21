alter table public.spaces
  add column allow_multiple_bookings_per_day boolean not null default true;

-- Older deployments may still have the legacy date-level uniqueness index.
-- Time overlaps remain protected by prevent_overlapping_active_bookings.
drop index if exists public.one_active_booking_per_space_date_idx;

comment on column public.spaces.allow_multiple_bookings_per_day is
  'When true, multiple non-overlapping bookings may be made on the same date. When false, any active booking reserves the entire date.';

notify pgrst, 'reload schema';
