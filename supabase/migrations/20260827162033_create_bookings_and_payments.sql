create extension if not exists btree_gist with schema extensions;

create type public.booking_status as enum (
  'pending_payment',
  'confirmed',
  'cancelled',
  'expired',
  'completed'
);

create type public.payment_status as enum (
  'pending',
  'success',
  'failed',
  'refunded',
  'reversed'
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  space_id uuid not null references public.spaces(id) on delete restrict,
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  customer_email text not null check (char_length(trim(customer_email)) between 3 and 320),
  customer_phone text not null check (char_length(trim(customer_phone)) between 7 and 40),
  customer_company text,
  purpose text,
  notes text check (notes is null or char_length(notes) <= 500),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0),
  amount numeric(12, 2) not null check (amount >= 0),
  currency varchar(3) not null default 'NGN',
  status public.booking_status not null default 'pending_payment',
  hold_expires_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (duration_minutes = (extract(epoch from (ends_at - starts_at)) / 60)::integer),
  check (status <> 'pending_payment' or hold_expires_at is not null)
);

alter table public.bookings
  add constraint prevent_overlapping_active_bookings
  exclude using gist (
    space_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status in ('pending_payment', 'confirmed'));

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  provider text not null default 'paystack' check (provider = 'paystack'),
  provider_reference text not null unique,
  provider_event_id text unique,
  amount numeric(12, 2) not null check (amount >= 0),
  currency varchar(3) not null default 'NGN',
  status public.payment_status not null default 'pending',
  payment_method text,
  paid_at timestamptz,
  gateway_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index bookings_space_starts_at_idx on public.bookings (space_id, starts_at);
create index bookings_status_starts_at_idx on public.bookings (status, starts_at);
create index bookings_created_at_idx on public.bookings (created_at desc);
create index payments_booking_id_idx on public.payments (booking_id);
create index payments_status_created_at_idx on public.payments (status, created_at desc);

create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_space_updated_at();

create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_space_updated_at();

alter table public.bookings enable row level security;
alter table public.payments enable row level security;

revoke all on public.bookings, public.payments from anon, authenticated;
grant select, update on public.bookings, public.payments to authenticated;

create policy "Administrators can read bookings"
on public.bookings for select to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update bookings"
on public.bookings for update to authenticated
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

create policy "Administrators can read payments"
on public.payments for select to authenticated
using (
  exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

create policy "Administrators can update payments"
on public.payments for update to authenticated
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
