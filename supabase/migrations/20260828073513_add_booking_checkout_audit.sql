alter table public.bookings
  add column checked_out_at timestamp with time zone;

alter table public.bookings
  add constraint bookings_checkout_matches_completed_status
  check (checked_out_at is null or status = 'completed');

comment on column public.bookings.checked_out_at is
  'Time an administrator checked the guest out and released the booking date.';
