import {
  lagosTime,
  listBookingWindows,
  overlaps,
  type BookingWindow,
} from "@/lib/bookings/availability";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PricingPeriod } from "@/types/space";

type Rule = { enabled: boolean; opensAt: string; closesAt: string };
const activeStatuses = ["pending_payment", "pending_confirmation", "confirmed"];
const pricingPeriods: PricingPeriod[] = [
  "hourly",
  "daily",
  "half_day",
  "full_day",
  "weekend",
  "weekly",
  "monthly",
  "annually",
];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const day = url.searchParams.get("date");
  const month = url.searchParams.get("month");
  const requestedDuration = Number(url.searchParams.get("duration") || 1);
  const requestedGuests = Number(url.searchParams.get("guests") || 1);
  if (!Number.isFinite(requestedDuration) || requestedDuration <= 0)
    return Response.json({ error: "Invalid duration." }, { status: 400 });
  if (!Number.isInteger(requestedGuests) || requestedGuests <= 0)
    return Response.json({ error: "Invalid guest count." }, { status: 400 });
  const duration = Math.max(1, Math.min(24 * 366, requestedDuration));
  const requestedPeriod = url.searchParams.get("period") ?? "hourly";
  if (!pricingPeriods.includes(requestedPeriod as PricingPeriod)) {
    return Response.json({ error: "Invalid pricing period." }, { status: 400 });
  }
  if (!day && !month)
    return Response.json({ error: "A date or month is required." }, { status: 400 });
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day))
    return Response.json({ error: "Invalid date." }, { status: 400 });
  if (month && !/^\d{4}-\d{2}$/.test(month))
    return Response.json({ error: "Invalid month." }, { status: 400 });

  const supabase = createAdminClient();
  let spaceQuery = supabase
    .from("spaces")
    .select("id,capacity,availability,lead_time_hours,allow_multiple_bookings_per_day")
    .eq("status", "published");
  spaceQuery = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? spaceQuery.eq("id", id)
    : spaceQuery.eq("slug", id);
  const { data: space, error } = await spaceQuery.maybeSingle();
  if (error || !space) return Response.json({ error: "Space not found." }, { status: 404 });
  if (requestedGuests > space.capacity) {
    return Response.json(
      { error: `This space can host at most ${space.capacity} guests.` },
      { status: 400 },
    );
  }

  const range = month ? monthRange(month) : dayRange(day!);
  const queryEnd = new Date(range.end.getTime() + duration * 60 * 60_000);
  const [{ data: bookings, error: bookingError }, { data: blocks, error: blockError }] =
    await Promise.all([
      supabase
        .from("bookings")
        .select("starts_at,ends_at,status,hold_expires_at,party_size")
        .eq("space_id", space.id)
        .in("status", activeStatuses)
        .lt("starts_at", queryEnd.toISOString())
        .gt("ends_at", range.start.toISOString()),
      supabase
        .from("space_blocks")
        .select("starts_at,ends_at")
        .or(`space_id.is.null,space_id.eq.${space.id}`)
        .lt("starts_at", queryEnd.toISOString())
        .gt("ends_at", range.start.toISOString()),
    ]);
  if (bookingError || blockError)
    return Response.json({ error: "Unable to load availability." }, { status: 500 });
  const now = new Date();
  const activeBookings = (bookings ?? []).filter(
    (booking) =>
      booking.status !== "pending_payment" ||
      !booking.hold_expires_at ||
      new Date(booking.hold_expires_at) > now,
  );
  const rules = space.availability as Record<string, Rule>;
  const earliestStart = new Date(now.getTime() + space.lead_time_hours * 60 * 60_000);
  const durationMinutes = Math.round(duration * 60);

  if (month) {
    const unavailableDates: string[] = [];
    const cursor = new Date(range.start);
    while (cursor < range.end) {
      const value = lagosDate(cursor);
      const dateRange = dayRange(value);
      const dateAlreadyReserved = activeBookings.some((booking) =>
        overlaps({ startsAt: dateRange.start, endsAt: dateRange.end }, booking),
      );
      if (!space.allow_multiple_bookings_per_day && dateAlreadyReserved) {
        unavailableDates.push(value);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        continue;
      }
      const rule = rules[weekday(cursor)];
      const windows = rule ? listBookingWindows({ day: value, durationMinutes, rule }) : [];
      if (
        !windows.some((window) =>
          isAvailable(
            window,
            activeBookings,
            blocks ?? [],
            earliestStart,
            space.capacity,
            requestedGuests,
          ),
        )
      )
        unavailableDates.push(value);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return Response.json({ unavailableDates });
  }

  const rule = rules[weekday(range.start)];
  if (!rule?.enabled) return Response.json({ times: [], slots: [] });
  if (
    !space.allow_multiple_bookings_per_day &&
    activeBookings.some((booking) =>
      overlaps({ startsAt: range.start, endsAt: range.end }, booking),
    )
  ) {
    return Response.json({ times: [], slots: [] });
  }

  const slots = listBookingWindows({ day: day!, durationMinutes, rule }).map((window) => {
    const occupiedCapacity = activeBookings
      .filter((booking) => overlaps(window, booking))
      .reduce((total, booking) => total + Number(booking.party_size || 1), 0);
    return {
      time: lagosTime(window.startsAt),
      available: isAvailable(
        window,
        activeBookings,
        blocks ?? [],
        earliestStart,
        space.capacity,
        requestedGuests,
      ),
      remainingCapacity: Math.max(space.capacity - occupiedCapacity, 0),
      durationMinutes: Math.round((window.endsAt.getTime() - window.startsAt.getTime()) / 60_000),
    };
  });
  return Response.json({
    times: slots.filter((slot) => slot.available).map((slot) => slot.time),
    slots,
    durationMinutes: slots[0]?.durationMinutes ?? durationMinutes,
  });
}

function isAvailable(
  window: BookingWindow,
  bookings: Array<{ starts_at: string; ends_at: string; party_size: number }>,
  blocks: Array<{ starts_at: string; ends_at: string }>,
  earliestStart: Date,
  capacity: number,
  requestedGuests: number,
) {
  const occupiedCapacity = bookings
    .filter((booking) => overlaps(window, booking))
    .reduce((total, booking) => total + Number(booking.party_size || 1), 0);
  return (
    window.startsAt >= earliestStart &&
    occupiedCapacity + requestedGuests <= capacity &&
    !blocks.some((block) => overlaps(window, block))
  );
}

function dayRange(day: string) {
  const start = new Date(`${day}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + 86_400_000) };
}
function monthRange(month: string) {
  const [year, value] = month.split("-").map(Number);
  return {
    start: new Date(`${month}-01T00:00:00+01:00`),
    end: new Date(Date.UTC(year, value, 1) - 3_600_000),
  };
}
function weekday(value: Date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Africa/Lagos" }).format(
    value,
  );
}
function lagosDate(value: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(value);
}
