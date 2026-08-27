"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

export async function updateBookingStatus(reference: string, status: "confirmed" | "cancelled") {
  await requireAdmin();
  const parsed = z.string().min(8).max(80).safeParse(reference);
  if (!parsed.success) return { ok: false, message: "Invalid booking reference." };
  const supabase = await createClient();
  if (status === "confirmed") {
    const { data: booking, error: lookupError } = await supabase
      .from("bookings")
      .select("id, payment_method, status, payments(id, status)")
      .eq("booking_reference", parsed.data)
      .single();
    if (lookupError) return { ok: false, message: lookupError.message };
    if (booking.payment_method !== "cash" || booking.status !== "pending_confirmation")
      return { ok: false, message: "Only pending cash bookings can be confirmed manually." };
    const payment = booking.payments?.[0];
    if (!payment) return { ok: false, message: "Cash payment record was not found." };
    const { error: paymentError } = await supabase
      .from("payments")
      .update({ status: "success", paid_at: new Date().toISOString(), payment_method: "cash" })
      .eq("id", payment.id);
    if (paymentError) return { ok: false, message: paymentError.message };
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
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${encodeURIComponent(parsed.data)}`);
  return { ok: true, message: `Booking ${status}.` };
}
