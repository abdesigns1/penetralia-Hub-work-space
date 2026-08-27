create table public.space_pricing_options (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  period text not null check (period in ('hourly', 'daily', 'half_day', 'full_day', 'weekly', 'monthly', 'annually')),
  amount numeric(12, 2) not null check (amount > 0),
  duration_minutes integer not null check (duration_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (space_id, period)
);

create index space_pricing_options_space_id_idx
  on public.space_pricing_options (space_id);

alter table public.space_pricing_options enable row level security;

grant select on public.space_pricing_options to anon, authenticated;
grant all on public.space_pricing_options to service_role;

create policy "Published space pricing is publicly readable"
  on public.space_pricing_options for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.spaces
      where spaces.id = space_pricing_options.space_id
        and spaces.status = 'published'
    )
  );

insert into public.space_pricing_options (space_id, period, amount, duration_minutes)
select id, 'hourly', price_per_hour, 60
from public.spaces
where price_per_hour > 0
on conflict (space_id, period) do nothing;

alter table public.bookings
  add column pricing_period text,
  add column pricing_option_id uuid references public.space_pricing_options(id) on delete restrict;

alter table public.bookings
  add constraint bookings_pricing_period_check
  check (pricing_period is null or pricing_period in ('hourly', 'daily', 'half_day', 'full_day', 'weekly', 'monthly', 'annually'));

create index bookings_pricing_option_id_idx on public.bookings (pricing_option_id);
