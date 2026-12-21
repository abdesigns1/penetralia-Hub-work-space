import "server-only";

import { lagosTime, listBookingWindows } from "@/lib/bookings/availability";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PricingPeriod } from "@/types/space";

export interface HoldInput {
  spaceSlug: string;
  date: string;
  time: string;
  durationHours: number;
  partySize: number;
  pricingPeriod: PricingPeriod;
  fullName: string;
  email: string;
  phone: string;
  company?: string;
  purpose?: string;
  notes?: string;
  paymentMethod?: "paystack" | "cash" | "bank_transfer";
}

export async function createBookingHold(input: HoldInput) {
  const supabase = createAdminClient();
  const [{ data: space, error: spaceError }, { data: settings, error: settingsError }] =
    await Promise.all([
      supabase
        .from("spaces")
        .select(
          "id, slug, status, capacity, lead_time_hours, minimum_hours, maximum_hours, availability, allow_multiple_bookings_per_day",
        )
        .eq("slug", input.spaceSlug)
        .eq("status", "published")
        .single(),
      supabase
        .from("platform_settings")
        .select("tax_rate, grace_period_minutes, overtime_rate")
        .eq("id", true)
        .single(),
    ]);
  if (spaceError) throw new Error("This space is not available for booking.");
  if (settingsError) throw new Error("Booking settings are temporarily unavailable.");
  if (!Number.isInteger(input.partySize) || input.partySize < 1) {
    throw new Error("Choose a valid number of guests.");
  }
  if (input.partySize > space.capacity) {
    throw new Error(`This space can host at most ${space.capacity} guests.`);
  }
  const { data: rate, error: rateError } = await supabase
    .from("space_pricing_options")
    .select("id, period, amount, duration_minutes")
    .eq("space_id", space.id)
    .eq("period", input.pricingPeriod)
    .single();
  if (rateError) throw new Error("Choose a valid pricing option.");

  const requestedStart = new Date(`${input.date}T${input.time}:00+01:00`);
  if (Number.isNaN(requestedStart.getTime())) throw new Error("Choose a valid date and time.");
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Africa/Lagos",
  }).format(requestedStart);
  const rule = (
    space.availability as Record<string, { enabled: boolean; opensAt: string; closesAt: string }>
  )[weekday];
  if (!rule?.enabled) throw new Error("That date is outside this space’s operating days.");

  const hourly = rate.period === "hourly";
  if (
    hourly &&
    (!Number.isInteger(input.durationHours) ||
      input.durationHours < space.minimum_hours ||
      input.durationHours > space.maximum_hours)
  ) {
    throw new Error(
      `Choose between ${space.minimum_hours} and ${space.maximum_hours} booking hours.`,
    );
  }
  const requestedDurationMinutes = hourly ? input.durationHours * 60 : rate.duration_minutes;
  const bookingWindows = listBookingWindows({
    day: input.date,
    durationMinutes: requestedDurationMinutes,
    rule,
  });
  const bookingWindow = bookingWindows.find((window) => lagosTime(window.startsAt) === input.time);
  if (!bookingWindow) throw new Error("That time is outside this space’s operating hours.");
  const { startsAt, endsAt } = bookingWindow;
  if (startsAt.getTime() <= Date.now()) throw new Error("Choose a future date and time.");
  if (startsAt.getTime() < Date.now() + space.lead_time_hours * 60 * 60 * 1000) {
    throw new Error(`This space requires at least ${space.lead_time_hours} hours’ notice.`);
  }
  await supabase
    .from("bookings")
    .update({ status: "expired" })
    .eq("status", "pending_payment")
    .lt("hold_expires_at", new Date().toISOString());
  const { data: blocks, error: blockError } = await supabase
    .from("space_blocks")
    .select("id")
    .or(`space_id.is.null,space_id.eq.${space.id}`)
    .lt("starts_at", endsAt.toISOString())
    .gt("ends_at", startsAt.toISOString())
    .limit(1);
  if (blockError) throw new Error("Unable to confirm availability. Please try again.");
  if (blocks?.length) throw new Error("That period is unavailable. Choose another time.");
  if (!space.allow_multiple_bookings_per_day) {
    const dayStart = new Date(`${input.date}T00:00:00+01:00`);
    const dayEnd = new Date(dayStart.getTime() + 86_400_000);
    const { data: sameDayBookings, error: sameDayError } = await supabase
      .from("bookings")
      .select("id")
      .eq("space_id", space.id)
      .in("status", ["pending_payment", "pending_confirmation", "confirmed"])
      .lt("starts_at", dayEnd.toISOString())
      .gt("ends_at", dayStart.toISOString())
      .limit(1);
    if (sameDayError) throw new Error("Unable to confirm availability. Please try again.");
    if (sameDayBookings?.length) {
      throw new Error("This space already has a booking on that date. Choose another date.");
    }
  } else {
    const { data: overlappingBookings, error: overlappingError } = await supabase
      .from("bookings")
      .select("party_size")
      .eq("space_id", space.id)
      .in("status", ["pending_payment", "pending_confirmation", "confirmed"])
      .lt("starts_at", endsAt.toISOString())
      .gt("ends_at", startsAt.toISOString());
    if (overlappingError) throw new Error("Unable to confirm availability. Please try again.");
    const occupiedCapacity = (overlappingBookings ?? []).reduce(
      (total, booking) => total + Number(booking.party_size || 1),
      0,
    );
    const remainingCapacity = Math.max(space.capacity - occupiedCapacity, 0);
    if (input.partySize > remainingCapacity) {
      throw new Error(
        remainingCapacity
          ? `Only ${remainingCapacity} guest spaces remain for that time.`
          : "That time is fully booked. Choose another slot.",
      );
    }
  }
  const subtotalAmount = roundMoney(
    hourly ? Number(rate.amount) * input.durationHours : Number(rate.amount),
  );
  const taxRate = Number(settings.tax_rate);
  const taxAmount = roundMoney(subtotalAmount * (taxRate / 100));
  const amount = roundMoney(subtotalAmount + taxAmount);
  const reference = createReference();
  const paymentMethod = input.paymentMethod ?? "paystack";
  const requiresManualConfirmation = ["cash", "bank_transfer"].includes(paymentMethod);

  const { data: booking, error } = await supabase
    .from("bookings")
    .insert({
      booking_reference: reference,
      space_id: space.id,
      customer_name: input.fullName.trim(),
      customer_email: input.email.trim().toLowerCase(),
      customer_phone: input.phone.trim(),
      customer_company: input.company?.trim() || null,
      purpose: input.purpose?.trim() || null,
      notes: input.notes?.trim() || null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      duration_minutes: Math.round((endsAt.getTime() - startsAt.getTime()) / 60_000),
      party_size: input.partySize,
      pricing_period: rate.period,
      pricing_option_id: rate.id,
      subtotal_amount: subtotalAmount,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      grace_period_minutes: settings.grace_period_minutes,
      overtime_rate: Number(settings.overtime_rate),
      amount,
      currency: "NGN",
      status: requiresManualConfirmation ? "pending_confirmation" : "pending_payment",
      payment_method: paymentMethod,
      hold_expires_at: requiresManualConfirmation
        ? null
        : new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    })
    .select("id, booking_reference, amount, currency, customer_email")
    .single();

  if (error?.code === "23P01") {
    throw new Error(error.message || "That time no longer has enough guest capacity.");
  }
  if (error?.code === "23505") throw new Error("Unable to create a unique booking reference.");
  if (error) throw new Error(error.message);
  return booking;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function createReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `PH-${date}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}
