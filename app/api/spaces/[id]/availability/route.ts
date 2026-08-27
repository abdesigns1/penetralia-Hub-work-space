import { createAdminClient } from "@/lib/supabase/admin";

type Rule = { enabled: boolean; opensAt: string; closesAt: string };
const activeStatuses = ["pending_payment", "pending_confirmation", "confirmed"];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const day = url.searchParams.get("date");
  const month = url.searchParams.get("month");
  const duration = Math.max(1, Math.min(24 * 366, Number(url.searchParams.get("duration") || 1)));
  if (!day && !month)
    return Response.json({ error: "A date or month is required." }, { status: 400 });
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day))
    return Response.json({ error: "Invalid date." }, { status: 400 });
  if (month && !/^\d{4}-\d{2}$/.test(month))
    return Response.json({ error: "Invalid month." }, { status: 400 });

  const supabase = createAdminClient();
  let spaceQuery = supabase.from("spaces").select("id,availability").eq("status", "published");
  spaceQuery = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? spaceQuery.eq("id", id)
    : spaceQuery.eq("slug", id);
  const { data: space, error } = await spaceQuery.maybeSingle();
  if (error || !space) return Response.json({ error: "Space not found." }, { status: 404 });

  const range = month ? monthRange(month) : dayRange(day!);
  const [{ data: bookings, error: bookingError }, { data: blocks, error: blockError }] =
    await Promise.all([
      supabase
        .from("bookings")
        .select("starts_at,ends_at")
        .eq("space_id", space.id)
        .in("status", activeStatuses)
        .lt("starts_at", range.end.toISOString())
        .gt("ends_at", range.start.toISOString()),
      supabase
        .from("space_blocks")
        .select("starts_at,ends_at")
        .or(`space_id.is.null,space_id.eq.${space.id}`)
        .lt("starts_at", range.end.toISOString())
        .gt("ends_at", range.start.toISOString()),
    ]);
  if (bookingError || blockError)
    return Response.json({ error: "Unable to load availability." }, { status: 500 });
  const rules = space.availability as Record<string, Rule>;

  if (month) {
    const unavailableDates: string[] = [];
    const cursor = new Date(range.start);
    while (cursor < range.end) {
      const value = lagosDate(cursor);
      const dateRange = dayRange(value);
      const occupied = (bookings ?? []).some(
        (item) => lagosDate(new Date(item.starts_at)) === value,
      );
      const blocked = (blocks ?? []).some(
        (item) =>
          new Date(item.starts_at) < dateRange.end && new Date(item.ends_at) > dateRange.start,
      );
      if (!rules[weekday(cursor)]?.enabled || occupied || blocked) unavailableDates.push(value);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return Response.json({ unavailableDates });
  }

  const rule = rules[weekday(range.start)];
  if (!rule?.enabled || (bookings ?? []).length || (blocks ?? []).length)
    return Response.json({ times: [] });
  const [openHour] = rule.opensAt.split(":").map(Number);
  const [closeHour] = rule.closesAt.split(":").map(Number);
  if (duration > closeHour - openHour) return Response.json({ times: [rule.opensAt] });
  const times: string[] = [];
  for (let hour = openHour; hour + duration <= closeHour; hour++)
    times.push(`${String(hour).padStart(2, "0")}:00`);
  return Response.json({ times });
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
