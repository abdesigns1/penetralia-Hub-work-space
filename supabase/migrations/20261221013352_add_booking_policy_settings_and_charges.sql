alter table public.platform_settings
  alter column tax_rate set default 7.50,
  add column operating_days text[] not null default array[
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ],
  add column operating_opens_at time not null default '08:00',
  add column operating_closes_at time not null default '18:00',
  add column grace_period_minutes integer not null default 20,
  add column overtime_rate numeric(12, 2) not null default 0;

alter table public.platform_settings
  add constraint platform_settings_operating_days_check
    check (operating_days <@ array[
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
    ]::text[] and cardinality(operating_days) > 0),
  add constraint platform_settings_operating_hours_check
    check (operating_closes_at > operating_opens_at),
  add constraint platform_settings_grace_period_check
    check (grace_period_minutes between 0 and 1440),
  add constraint platform_settings_overtime_rate_check
    check (overtime_rate >= 0);

update public.platform_settings
set tax_rate = 7.50,
    operating_days = array['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    operating_opens_at = '08:00',
    operating_closes_at = '18:00',
    grace_period_minutes = 20,
    preferences = jsonb_set(preferences, '{notify_new_booking}', 'true'::jsonb, true)
where id = true;

alter table public.bookings
  add column subtotal_amount numeric(12, 2) not null default 0,
  add column tax_rate numeric(5, 2) not null default 0,
  add column tax_amount numeric(12, 2) not null default 0,
  add column grace_period_minutes integer not null default 20,
  add column overtime_rate numeric(12, 2) not null default 0,
  add column overtime_minutes integer not null default 0,
  add column overtime_amount numeric(12, 2) not null default 0;

update public.bookings
set subtotal_amount = amount
where subtotal_amount = 0;

alter table public.bookings
  add constraint bookings_tax_rate_check check (tax_rate between 0 and 100),
  add constraint bookings_tax_amount_check check (tax_amount >= 0),
  add constraint bookings_subtotal_amount_check check (subtotal_amount >= 0),
  add constraint bookings_grace_period_check check (grace_period_minutes between 0 and 1440),
  add constraint bookings_overtime_rate_check check (overtime_rate >= 0),
  add constraint bookings_overtime_minutes_check check (overtime_minutes >= 0),
  add constraint bookings_overtime_amount_check check (overtime_amount >= 0);

update public.spaces
set availability = jsonb_build_object(
  'Monday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Tuesday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Wednesday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Thursday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Friday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Saturday', jsonb_build_object('enabled', true, 'opensAt', '08:00', 'closesAt', '18:00'),
  'Sunday', jsonb_build_object('enabled', false, 'opensAt', '08:00', 'closesAt', '18:00')
);

update public.spaces
set capacity = 20
where lower(category) like '%meeting%'
   or lower(category) like '%conference%'
   or lower(name) like '%meeting%'
   or lower(name) like '%conference%'
   or lower(name) like '%boardroom%';

update public.spaces
set capacity = 50
where lower(category) like '%training%'
   or lower(name) like '%training%';

update public.spaces
set capacity = 7
where lower(category) like '%podcast%'
   or lower(name) like '%podcast%'
   or lower(name) like '%creator studio%';

comment on column public.platform_settings.overtime_rate is
  'Charge in NGN for each started overtime hour after the grace period.';
comment on column public.bookings.amount is
  'Booking total including VAT, excluding any overtime charge assessed at checkout.';
comment on column public.bookings.overtime_amount is
  'Additional amount due for overtime assessed when an administrator checks the guest out.';

notify pgrst, 'reload schema';
