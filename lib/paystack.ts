import "server-only";

import { notifyBookingPaid } from "@/lib/email/notifications";
import { createAdminClient } from "@/lib/supabase/admin";

interface PaystackVerification {
  status: boolean;
  message: string;
  data: {
    id: number;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    paid_at: string | null;
    channel: string | null;
    gateway_response: string | null;
  };
}

export function getPaystackSecret() {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("Paystack is not configured.");
  return secret;
}

export async function verifyPaystackTransaction(reference: string) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${getPaystackSecret()}` }, cache: "no-store" },
  );
  const result = (await response.json()) as PaystackVerification;
  if (!response.ok || !result.status)
    throw new Error(result.message || "Payment verification failed.");
  return result.data;
}

export async function reconcileSuccessfulPayment(data: PaystackVerification["data"]) {
  const supabase = createAdminClient();
  const { data: payment, error } = await supabase
    .from("payments")
    .select("id, booking_id, amount, currency, status")
    .eq("provider_reference", data.reference)
    .single();
  if (error) throw new Error("Payment record was not found.");
  if (
    Math.round(Number(payment.amount) * 100) !== data.amount ||
    payment.currency !== data.currency
  ) {
    throw new Error("The verified payment amount does not match the booking.");
  }
  if (data.status !== "success") return { success: false, bookingId: payment.booking_id };

  const { data: updatedPayment, error: paymentError } = await supabase
    .from("payments")
    .update({
      status: "success",
      provider_event_id: String(data.id),
      paid_at: data.paid_at ?? new Date().toISOString(),
      payment_method: data.channel,
      gateway_response: { status: data.status, response: data.gateway_response },
    })
    .eq("id", payment.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (paymentError) throw new Error(paymentError.message);

  const { error: bookingError } = await supabase
    .from("bookings")
    .update({ status: "confirmed", confirmed_at: new Date().toISOString(), hold_expires_at: null })
    .eq("id", payment.booking_id)
    .in("status", ["pending_payment", "confirmed"]);
  if (bookingError) throw new Error(bookingError.message);

  if (updatedPayment) await notifyBookingPaid(payment.booking_id);

  return {
    success: true,
    bookingId: payment.booking_id,
    newlyConfirmed: Boolean(updatedPayment),
  };
}
