alter table public.bookings
  add column party_size integer not null default 1
  check (party_size > 0);

alter table public.bookings
  drop constraint if exists prevent_overlapping_active_bookings;

create or replace function public.enforce_booking_guest_capacity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  space_capacity integer;
  shares_capacity boolean;
  occupied_capacity integer;
  local_day_start timestamptz;
  local_day_end timestamptz;
begin
  if new.status not in ('pending_payment', 'pending_confirmation', 'confirmed') then
    return new;
  end if;

  -- Locking the space row serializes concurrent capacity checks for this space.
  select s.capacity, s.allow_multiple_bookings_per_day
    into space_capacity, shares_capacity
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if space_capacity is null then
    raise exception using
      errcode = '23503',
      message = 'The selected space no longer exists.';
  end if;

  if new.party_size > space_capacity then
    raise exception using
      errcode = '23514',
      message = format('This space can host at most %s guests.', space_capacity);
  end if;

  if not shares_capacity then
    local_day_start := date_trunc('day', new.starts_at at time zone 'Africa/Lagos')
      at time zone 'Africa/Lagos';
    local_day_end := local_day_start + interval '1 day';

    if exists (
      select 1
      from public.bookings as b
      where b.space_id = new.space_id
        and b.id is distinct from new.id
        and b.status in ('pending_payment', 'pending_confirmation', 'confirmed')
        and (b.status <> 'pending_payment' or b.hold_expires_at is null or b.hold_expires_at > now())
        and tstzrange(b.starts_at, b.ends_at, '[)')
          && tstzrange(local_day_start, local_day_end, '[)')
    ) then
      raise exception using
        errcode = '23P01',
        message = 'This space already has a booking on that date.';
    end if;

    return new;
  end if;

  select coalesce(sum(b.party_size), 0)::integer
    into occupied_capacity
  from public.bookings as b
  where b.space_id = new.space_id
    and b.id is distinct from new.id
    and b.status in ('pending_payment', 'pending_confirmation', 'confirmed')
    and (b.status <> 'pending_payment' or b.hold_expires_at is null or b.hold_expires_at > now())
    and tstzrange(b.starts_at, b.ends_at, '[)')
      && tstzrange(new.starts_at, new.ends_at, '[)');

  if occupied_capacity + new.party_size > space_capacity then
    raise exception using
      errcode = '23P01',
      message = format(
        'Only %s guest spaces remain for that time.',
        greatest(space_capacity - occupied_capacity, 0)
      );
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_booking_guest_capacity on public.bookings;
create trigger enforce_booking_guest_capacity
before insert or update of space_id, starts_at, ends_at, party_size, status, hold_expires_at
on public.bookings
for each row
execute function public.enforce_booking_guest_capacity();

comment on column public.bookings.party_size is
  'Number of guests whose capacity is reserved by this booking.';

notify pgrst, 'reload schema';
