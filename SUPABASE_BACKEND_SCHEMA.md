# Workspace Booking Platform — Supabase Backend Schema

**Version:** 1.0  
**Database:** Supabase PostgreSQL  
**Time convention:** UTC `timestamptz`; display in `Africa/Lagos`

## 1. Design principles

- Customers do not have Supabase Auth accounts.
- Public booking writes go through trusted server code.
- Payment and booking status are independent.
- Schedules, blocks, and reservations are separate concepts.
- Active overlaps are rejected by PostgreSQL, not only application code.
- Monetary values use `numeric(12,2)` in major currency units.
- Schema changes are applied through versioned migrations.

## 2. Relationship overview

```text
auth.users 1─1 admin_profiles

space_categories 1─N spaces
spaces N─N amenities (through space_amenities)
spaces 1─N space_availability
spaces 1─N blocked_periods
spaces 1─N bookings
bookings 1─N payments
bookings 1─N email_deliveries (recommended)
```

## 3. Extensions and enums

```sql
create extension if not exists btree_gist;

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
```

## 4. Core tables

### `admin_profiles`

```sql
create table public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Passwords and login credentials remain in Supabase Auth.

### `space_categories`

```sql
create table public.space_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);
```

### `spaces`

```sql
create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.space_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  capacity integer check (capacity is null or capacity > 0),
  price_per_hour numeric(12,2) not null check (price_per_hour >= 0),
  currency varchar(3) not null default 'NGN',
  minimum_duration_minutes integer not null default 60
    check (minimum_duration_minutes > 0),
  maximum_duration_minutes integer
    check (maximum_duration_minutes is null or maximum_duration_minutes > 0),
  booking_increment_minutes integer not null default 60
    check (booking_increment_minutes > 0),
  location text,
  rules text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    maximum_duration_minutes is null
    or maximum_duration_minutes >= minimum_duration_minutes
  )
);
```

For multiple images, prefer a separate `space_images` table over one `image_url` column.

### `space_images`

```sql
create table public.space_images (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
```

### `amenities` and `space_amenities`

```sql
create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  created_at timestamptz not null default now()
);

create table public.space_amenities (
  space_id uuid not null references public.spaces(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete cascade,
  primary key (space_id, amenity_id)
);
```

### `space_availability`

Multiple rows per weekday allow split hours.

```sql
create table public.space_availability (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  opening_time time not null,
  closing_time time not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  check (closing_time > opening_time),
  unique (space_id, day_of_week, opening_time, closing_time)
);
```

Convention: `0 = Sunday` through `6 = Saturday`. Overnight operating intervals are outside MVP scope and should be represented as two daily intervals if later supported.

### `blocked_periods`

```sql
create table public.blocked_periods (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
```

### `bookings`

```sql
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  space_id uuid not null references public.spaces(id) on delete restrict,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  customer_company text,
  purpose text,
  notes text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0),
  amount numeric(12,2) not null check (amount >= 0),
  currency varchar(3) not null default 'NGN',
  status public.booking_status not null default 'pending_payment',
  hold_expires_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (
    duration_minutes = (extract(epoch from (ends_at - starts_at)) / 60)::integer
  ),
  check (status <> 'pending_payment' or hold_expires_at is not null)
);
```

### `payments`

```sql
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  provider text not null check (provider in ('paystack', 'flutterwave')),
  provider_reference text not null unique,
  provider_event_id text unique,
  amount numeric(12,2) not null check (amount >= 0),
  currency varchar(3) not null default 'NGN',
  status public.payment_status not null default 'pending',
  paid_at timestamptz,
  gateway_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Store only redacted gateway data. Never store secrets or card details.

### `email_deliveries` (recommended)

```sql
create table public.email_deliveries (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  template text not null,
  deduplication_key text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  attempt_count integer not null default 0,
  provider_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

## 5. Double-booking protection

A static exclusion constraint can safely block `pending_payment` and `confirmed` rows, but PostgreSQL cannot make that constraint depend on the changing current time. Therefore expired pending holds must be transitioned to `expired` before a conflicting insert.

```sql
alter table public.bookings
add constraint prevent_overlapping_active_bookings
exclude using gist (
  space_id with =,
  tstzrange(starts_at, ends_at, '[)') with &&
)
where (status in ('pending_payment', 'confirmed'));
```

The trusted hold-creation database function should, in one transaction:

1. mark elapsed overlapping `pending_payment` rows as `expired`;
2. validate schedules and blocks;
3. calculate or validate the server-authoritative quote; and
4. insert the new hold.

If two requests race, the exclusion constraint permits only one.

## 6. Recommended indexes

```sql
create index bookings_space_starts_idx
  on public.bookings (space_id, starts_at);

create index bookings_status_starts_idx
  on public.bookings (status, starts_at);

create index bookings_hold_expiry_idx
  on public.bookings (hold_expires_at)
  where status = 'pending_payment';

create index blocked_periods_space_starts_idx
  on public.blocked_periods (space_id, starts_at);

create index payments_booking_idx
  on public.payments (booking_id);

create index spaces_active_category_idx
  on public.spaces (is_active, category_id);
```

## 7. Updated-at trigger

```sql
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
```

Attach this trigger to mutable tables such as `spaces`, `bookings`, `payments`, `admin_profiles`, and `email_deliveries`.

## 8. Row Level Security

Enable RLS on all tables exposed through the Supabase API.

```sql
alter table public.admin_profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
-- Repeat for all public-schema tables.
```

Recommended policy model:

- Anonymous users may read only sanitized active-space catalogue data, if direct reads are used.
- Anonymous users receive no direct access to bookings, payments, admin profiles, blocks, or internal schedules.
- Admin policies use a non-recursive helper function that checks `admin_profiles` for `auth.uid()`.
- Trusted server code uses the service role only in server-only modules.

Prefer a public read-only view for catalogue data rather than broad table policies. Review every view's security behavior before exposing it.

## 9. Storage

Use a Supabase Storage bucket for space images.

- Public read is acceptable for published marketing images.
- Only admins may upload, replace, or delete objects.
- Persist object paths rather than expiring signed URLs.
- Validate file type, file size, and generated object names server-side.

## 10. Transactional functions

Recommended database functions/RPCs:

- `create_booking_hold(...)` — expiry cleanup, rule validation, price calculation, and atomic insert;
- `confirm_verified_payment(...)` — locks rows and performs idempotent payment/booking transition;
- `expire_booking_holds()` — marks elapsed holds expired;
- `modify_booking(...)` — authorized, conflict-safe admin change.

Functions that use `security definer` must set a safe `search_path`, validate caller intent, and revoke public execution unless explicitly required.

## 11. Seed data

Development seed data should include:

- initial categories;
- representative amenities;
- two or three sample spaces;
- weekly opening hours;
- one blocked period; and
- bookings in each relevant state.

Never seed production admin passwords or real customer data.

## 12. Migration order

1. Extensions and enums.
2. Core lookup and admin tables.
3. Spaces, images, amenities, and schedules.
4. Blocks, bookings, payments, and email delivery.
5. Constraints and indexes.
6. Helper functions and triggers.
7. RLS policies and grants.
8. Storage policies.
9. Development seed data in a separate seed script.
