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
  const { data: booking, error } = await supabase
    .from("bookings")
    .update({
      status: "completed",
      checked_out_at: new Date().toISOString(),
      hold_expires_at: null,
    })
    .eq("booking_reference", parsed.data)
    .eq("status", "confirmed")
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!booking) {
    return { ok: false, message: "Only a confirmed booking can be checked out." };
  }

  await notifyBookingCompleted(parsed.data);

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/bookings/${encodeURIComponent(parsed.data)}`);

  return {
    ok: true,
    message: "Guest checked out. The booking date is now available again.",
  };
}
