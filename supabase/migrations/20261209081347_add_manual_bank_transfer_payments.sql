alter table public.platform_settings
  add column if not exists bank_name text not null default '',
  add column if not exists bank_account_name text not null default '',
  add column if not exists bank_account_number text not null default '',
  add column if not exists bank_transfer_instructions text not null default
    'Use your booking reference as the transfer narration. Keep your transfer receipt as proof of payment.';

alter table public.bookings
  drop constraint if exists bookings_payment_method_check;

alter table public.bookings
  add constraint bookings_payment_method_check
  check (payment_method in ('paystack', 'cash', 'bank_transfer'));

alter table public.payments
  drop constraint if exists payments_provider_check;

alter table public.payments
  add constraint payments_provider_check
  check (provider in ('paystack', 'cash', 'bank_transfer'));

notify pgrst, 'reload schema';
