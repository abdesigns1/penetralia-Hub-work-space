"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/require-admin";
import {
  notifyBookingCancelled,
  notifyBookingCompleted,
  notifyBookingPaid,
} from "@/lib/email/notifications";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateBookingStatus(reference: string, status: "confirmed" | "cancelled") {
  await requireAdmin();
  const parsed = z.string().min(8).max(80).safeParse(reference);
  if (!parsed.success) return { ok: false, message: "Invalid booking reference." };
  const supabase = await createClient();
  let paidBookingId: string | null = null;
  if (status === "confirmed") {
    const { data: booking, error: lookupError } = await supabase
      .from("bookings")
      .select("id, payment_method, status, payments(id, status, receipt_path)")
      .eq("booking_reference", parsed.data)
      .single();
    if (lookupError) return { ok: false, message: lookupError.message };
    const manualPaymentMethods = ["cash", "bank_transfer"];
    if (
      !manualPaymentMethods.includes(booking.payment_method) ||
      booking.status !== "pending_confirmation"
    )
      return { ok: false, message: "Only pending manual payments can be confirmed." };
    const payment = booking.payments?.[0];
    if (!payment) return { ok: false, message: "Payment record was not found." };
    if (payment.status !== "pending") {
      return { ok: false, message: "This payment is no longer pending." };
    }
    if (booking.payment_method === "bank_transfer" && !payment.receipt_path) {
      return {
        ok: false,
        message:
          "The customer must upload a payment receipt before this transfer can be confirmed.",
      };
    }
    const { data: updatedPayment, error: paymentError } = await supabase
      .from("payments")
      .update({
        status: "success",
        paid_at: new Date().toISOString(),
        payment_method: booking.payment_method,
      })
      .eq("id", payment.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (paymentError) return { ok: false, message: paymentError.message };
    if (!updatedPayment) return { ok: false, message: "This payment is no longer pending." };
    paidBookingId = booking.id;
  }
  const changes =
    status === "confirmed"
      ? { status, confirmed_at: new Date().toISOString(), hold_expires_at: null }
      : { status, cancelled_at: new Date().toISOString() };
  const { error } = await supabase
    .from("bookings")
    .update(changes)
    .eq("booking_reference", parsed.data);
  if (error) return { ok: false, message: error.message };

  if (status === "confirmed" && paidBookingId) await notifyBookingPaid(paidBookingId);
  if (status === "cancelled") await notifyBookingCancelled(parsed.data);

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/bookings/${encodeURIComponent(parsed.data)}`);
  return {
    ok: true,
    message:
      status === "confirmed" ? "Payment recorded and booking confirmed." : "Booking cancelled.",
  };
}

export async function markManualPaymentPaid(reference: string) {
  return updateBookingStatus(reference, "confirmed");
}

export async function checkoutBooking(reference: string) {
  await requireAdmin();

  const parsed = z.string().min(8).max(80).safeParse(reference);
  if (!parsed.success) return { ok: false, message: "Invalid booking reference." };

  const supabase = await createClient();
  const { data: currentBooking, error: lookupError } = await supabase
    .from("bookings")
    .select("id, ends_at, grace_period_minutes, overtime_rate, status")
    .eq("booking_reference", parsed.data)
    .single();
  if (lookupError) return { ok: false, message: lookupError.message };
  if (currentBooking.status !== "confirmed") {
    return { ok: false, message: "Only a confirmed booking can be checked out." };
  }

  const checkedOutAt = new Date();
  const overtimeStartsAt = new Date(
    new Date(currentBooking.ends_at).getTime() + currentBooking.grace_period_minutes * 60_000,
  );
  const overtimeMinutes = Math.max(
    0,
    Math.ceil((checkedOutAt.getTime() - overtimeStartsAt.getTime()) / 60_000),
  );
  const overtimeAmount =
    overtimeMinutes > 0
      ? Math.ceil(overtimeMinutes / 60) * Number(currentBooking.overtime_rate)
      : 0;

  const { data: booking, error } = await supabase
    .from("bookings")
    .update({
      status: "completed",
      checked_out_at: checkedOutAt.toISOString(),
      hold_expires_at: null,
      overtime_minutes: overtimeMinutes,
      overtime_amount: overtimeAmount,
    })
    .eq("booking_reference", parsed.data)
    .eq("status", "confirmed")
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!booking) {
    return { ok: false, message: "Only a confirmed booking can be checked out." };
  }

  if (overtimeAmount > 0) {
    const { error: overtimePaymentError } = await createAdminClient()
      .from("payments")
      .insert({
        booking_id: currentBooking.id,
        provider: "cash",
        provider_reference: `OVERTIME-${parsed.data}`,
        amount: overtimeAmount,
        currency: "NGN",
        status: "pending",
        payment_method: "cash",
      });
    if (overtimePaymentError) {
      return {
        ok: false,
        message: `Guest checked out, but the overtime payment could not be recorded: ${overtimePaymentError.message}`,
      };
    }
  }

  await notifyBookingCompleted(parsed.data);

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/bookings/${encodeURIComponent(parsed.data)}`);

  return {
    ok: true,
    message:
      overtimeAmount > 0
        ? `Guest checked out with ${overtimeMinutes} overtime minutes. ${formatNaira(overtimeAmount)} is pending payment.`
        : "Guest checked out. No overtime charge was incurred.",
  };
}

export async function markOvertimePaymentPaid(reference: string) {
  await requireAdmin();
  const parsed = z.string().min(8).max(80).safeParse(reference);
  if (!parsed.success) return { ok: false, message: "Invalid booking reference." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .update({ status: "success", paid_at: new Date().toISOString() })
    .eq("provider_reference", `OVERTIME-${parsed.data}`)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, message: error.message };
  if (!data) return { ok: false, message: "No pending overtime payment was found." };

  revalidatePath("/admin/payments");
  revalidatePath(`/admin/bookings/${encodeURIComponent(parsed.data)}`);
  return { ok: true, message: "Overtime payment recorded as paid." };
}

function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}
