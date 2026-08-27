alter table public.bookings
  add column payment_method text not null default 'paystack'
  check (payment_method in ('paystack', 'cash'));

alter table public.bookings drop constraint prevent_overlapping_active_bookings;
alter table public.bookings
  add constraint prevent_overlapping_active_bookings
  exclude using gist (
    space_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status in ('pending_payment', 'pending_confirmation', 'confirmed'));

alter table public.payments drop constraint payments_provider_check;
alter table public.payments
  add constraint payments_provider_check check (provider in ('paystack', 'cash'));
