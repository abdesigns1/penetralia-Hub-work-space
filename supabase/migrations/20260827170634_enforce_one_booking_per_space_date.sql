alter table public.bookings
  add column booking_date_lagos date
  generated always as ((starts_at at time zone 'Africa/Lagos')::date) stored;

create unique index one_active_booking_per_space_date_idx
on public.bookings (space_id, booking_date_lagos)
where status in ('pending_payment', 'pending_confirmation', 'confirmed');
