import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { PricingPeriod } from "@/types/space";

export interface HoldInput {
  spaceSlug: string;
  date: string;
  time: string;
  durationHours: number;
  pricingPeriod: PricingPeriod;
  fullName: string;
  email: string;
  phone: string;
  company?: string;
  purpose?: string;
  notes?: string;
  paymentMethod?: "paystack" | "cash";
}

export async function createBookingHold(input: HoldInput) {
  const supabase = createAdminClient();
  const { data: space, error: spaceError } = await supabase
    .from("spaces")
    .select("id, slug, status, lead_time_hours, availability")
    .eq("slug", input.spaceSlug)
    .eq("status", "published")
    .single();
  if (spaceError) throw new Error("This space is not available for booking.");
  const { data: rate, error: rateError } = await supabase
    .from("space_pricing_options")
    .select("id, period, amount, duration_minutes")
    .eq("space_id", space.id)
    .eq("period", input.pricingPeriod)
    .single();
  if (rateError) throw new Error("Choose a valid pricing option.");

  const startsAt = new Date(`${input.date}T${input.time}:00+01:00`);
  if (Number.isNaN(startsAt.getTime())) throw new Error("Choose a valid date and time.");
  if (startsAt.getTime() <= Date.now()) throw new Error("Choose a future date and time.");
  const endsAt = new Date(startsAt.getTime() + rate.duration_minutes * 60 * 1000);
  if (startsAt.getTime() < Date.now() + space.lead_time_hours * 60 * 60 * 1000) {
    throw new Error(`This space requires at least ${space.lead_time_hours} hours’ notice.`);
  }
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Africa/Lagos",
  }).format(startsAt);
  const rule = (
    space.availability as Record<string, { enabled: boolean; opensAt: string; closesAt: string }>
  )[weekday];
  const localTime = (value: Date) =>
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Africa/Lagos",
    }).format(value);
  const mustEndWithinBusinessHours = ["hourly", "half_day", "full_day"].includes(rate.period);
  if (
    !rule?.enabled ||
    localTime(startsAt) < rule.opensAt ||
    (mustEndWithinBusinessHours && localTime(endsAt) > rule.closesAt)
  ) {
    throw new Error("That time is outside this space’s operating hours.");
  }
  const { data: blocks, error: blockError } = await supabase
    .from("space_blocks")
    .select("id")
    .or(`space_id.is.null,space_id.eq.${space.id}`)
    .lt("starts_at", endsAt.toISOString())
    .gt("ends_at", startsAt.toISOString())
    .limit(1);
  if (blockError) throw new Error("Unable to confirm availability. Please try again.");
  if (blocks?.length) throw new Error("That period is unavailable. Choose another time.");
  const amount = Number(rate.amount);
  const reference = createReference();
  const paymentMethod = input.paymentMethod ?? "paystack";

  await supabase
    .from("bookings")
    .update({ status: "expired" })
    .eq("status", "pending_payment")
    .lt("hold_expires_at", new Date().toISOString());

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
      duration_minutes: rate.duration_minutes,
      pricing_period: rate.period,
      pricing_option_id: rate.id,
      amount,
      currency: "NGN",
      status: paymentMethod === "cash" ? "pending_confirmation" : "pending_payment",
      payment_method: paymentMethod,
      hold_expires_at:
        paymentMethod === "cash" ? null : new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    })
    .select("id, booking_reference, amount, currency, customer_email")
    .single();

  if (error?.code === "23P01") throw new Error("That time was just booked. Choose another slot.");
  if (error?.code === "23505")
    throw new Error("This space already has a booking on that date. Choose another date.");
  if (error) throw new Error(error.message);
  return booking;
}

function createReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `PH-${date}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}
