alter table public.space_pricing_options drop constraint space_pricing_options_period_check;
alter table public.space_pricing_options add constraint space_pricing_options_period_check
  check (period in ('hourly', 'daily', 'half_day', 'full_day', 'weekend', 'weekly', 'monthly', 'annually'));
alter table public.bookings drop constraint bookings_pricing_period_check;
alter table public.bookings add constraint bookings_pricing_period_check
  check (pricing_period is null or pricing_period in ('hourly', 'daily', 'half_day', 'full_day', 'weekend', 'weekly', 'monthly', 'annually'));
