alter table public.bookings
  drop constraint bookings_pricing_option_id_fkey;

alter table public.bookings
  add constraint bookings_pricing_option_id_fkey
  foreign key (pricing_option_id)
  references public.space_pricing_options (id)
  on delete set null;

comment on column public.bookings.pricing_option_id is
  'Optional reference to the current pricing option. Historical amount and period remain snapshotted on the booking if the option is removed.';
