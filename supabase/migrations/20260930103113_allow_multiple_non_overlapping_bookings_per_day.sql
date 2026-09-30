-- Time-range exclusion already prevents overlapping active bookings. Removing
-- this date-level index allows other non-overlapping times on the same date.
drop index if exists public.one_active_booking_per_space_date_idx;
