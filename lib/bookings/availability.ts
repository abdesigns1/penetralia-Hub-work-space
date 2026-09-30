import type { PricingPeriod } from "@/types/space";

export type AvailabilityRule = {
  enabled: boolean;
  opensAt: string;
  closesAt: string;
};

export type BookingWindow = {
  startsAt: Date;
  endsAt: Date;
};

const SLOT_INTERVAL_MINUTES = 60;

export function listBookingWindows({
  day,
  period,
  durationMinutes,
  rule,
}: {
  day: string;
  period: PricingPeriod;
  durationMinutes: number;
  rule: AvailabilityRule;
}): BookingWindow[] {
  if (!rule.enabled) return [];

  const opensAt = lagosDateTime(day, rule.opensAt);
  const closesAt = lagosDateTime(day, rule.closesAt);
  if (Number.isNaN(opensAt.getTime()) || Number.isNaN(closesAt.getTime()) || closesAt <= opensAt)
    return [];

  if (period === "full_day") return [{ startsAt: opensAt, endsAt: closesAt }];

  const durationMilliseconds = durationMinutes * 60_000;
  if (durationMilliseconds > closesAt.getTime() - opensAt.getTime()) {
    return [
      {
        startsAt: opensAt,
        endsAt: new Date(opensAt.getTime() + durationMilliseconds),
      },
    ];
  }

  const windows: BookingWindow[] = [];
  for (
    let startsAt = opensAt;
    startsAt.getTime() + durationMilliseconds <= closesAt.getTime();
    startsAt = new Date(startsAt.getTime() + SLOT_INTERVAL_MINUTES * 60_000)
  ) {
    windows.push({
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationMilliseconds),
    });
  }
  return windows;
}

export function overlaps(window: BookingWindow, interval: { starts_at: string; ends_at: string }) {
  return (
    new Date(interval.starts_at) < window.endsAt && new Date(interval.ends_at) > window.startsAt
  );
}

export function lagosTime(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Lagos",
  }).format(value);
}

function lagosDateTime(day: string, time: string) {
  return new Date(`${day}T${time}:00+01:00`);
}
