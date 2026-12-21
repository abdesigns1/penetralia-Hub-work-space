create table public.platform_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'The Penetralia Hub',
  support_email text not null default 'bookings@penetraliahub.com',
  phone text not null default '',
  address text not null default 'Penetralia Hub, Lagos, Nigeria',
  timezone text not null default 'Africa/Lagos',
  minimum_booking_hours integer not null default 1 check (minimum_booking_hours > 0),
  turnover_buffer_minutes integer not null default 30 check (turnover_buffer_minutes >= 0),
  booking_lead_hours integer not null default 2 check (booking_lead_hours >= 0),
  maximum_advance_days integer not null default 90 check (maximum_advance_days > 0),
  cancellation_policy text not null default 'Customers may cancel up to 24 hours before their booking. Refund eligibility is reviewed by an administrator.',
  statement_descriptor text not null default 'PENETRALIA HUB',
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  preferences jsonb not null default '{"require_payment":true,"allow_manual_bookings":true,"send_receipts":true,"allow_refund_requests":true,"notify_new_booking":true,"notify_payment_verified":true,"notify_booking_approved":true,"notify_booking_cancelled":true,"daily_summary":false,"signin_alerts":true}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (true);

create table public.space_blocks (
  id uuid primary key default gen_random_uuid(),
  space_id uuid references public.spaces(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default 'Unavailable',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index space_blocks_space_starts_idx on public.space_blocks (space_id, starts_at);
alter table public.platform_settings enable row level security;
alter table public.space_blocks enable row level security;
grant select, update on public.platform_settings to authenticated;
grant select, insert, update, delete on public.space_blocks to authenticated;

create policy "Administrators manage platform settings" on public.platform_settings
for all to authenticated
using (exists (select 1 from public.admin_profiles where id = (select auth.uid()) and role in ('admin','owner')))
with check (exists (select 1 from public.admin_profiles where id = (select auth.uid()) and role in ('admin','owner')));

create policy "Administrators manage space blocks" on public.space_blocks
for all to authenticated
using (exists (select 1 from public.admin_profiles where id = (select auth.uid()) and role in ('admin','owner')))
with check (exists (select 1 from public.admin_profiles where id = (select auth.uid()) and role in ('admin','owner')));

create trigger platform_settings_set_updated_at before update on public.platform_settings
for each row execute function public.set_space_updated_at();
