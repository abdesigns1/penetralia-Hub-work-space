import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import { sendEmail } from "./client";
import {
  adminBookingEmail,
  bankTransferBookingReceivedEmail,
  bookingCancelledEmail,
  bookingCompletedEmail,
  bookingConfirmedEmail,
  cashBookingReceivedEmail,
  paymentReceiptUploadedEmail,
  type BookingEmailDetails,
} from "./templates";

interface BookingNotificationRow {
  booking_reference: string;
  customer_name: string;
  customer_email: string;
  starts_at: string;
  ends_at: string;
  subtotal_amount: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  amount: number | string;
  currency: string;
  payment_method: "cash" | "paystack" | "bank_transfer";
  pricing_period: string | null;
  party_size: number;
  spaces: { name: string; location: string };
}

interface NotificationSettings {
  business_name: string;
  support_email: string;
  bank_name: string;
  bank_account_name: string;
  bank_account_number: string;
  bank_transfer_instructions: string;
  preferences: Record<string, boolean>;
}

export async function notifyCashBookingCreated(bookingId: string) {
  await safelyNotify("cash-booking-created", async () => {
    const { booking, settings } = await loadNotificationContext("id", bookingId);
    const details = mapBooking(booking);

    await Promise.all([
      sendEmail({
        to: booking.customer_email,
        subject: `Booking pending approval — ${booking.booking_reference}`,
        html: cashBookingReceivedEmail(details),
        replyTo: settings.support_email,
        tag: "cash-booking-customer",
      }),
      sendEmail({
        to: settings.support_email,
        subject: `Booking pending approval — ${booking.booking_reference}`,
        html: adminBookingEmail(details, { paymentStatus: "Pending cash payment" }),
        replyTo: booking.customer_email,
        tag: "cash-booking-admin",
      }),
    ]);
  });
}

export async function notifyBankTransferBookingCreated(bookingId: string) {
  await safelyNotify("bank-transfer-booking-created", async () => {
    const { booking, settings } = await loadNotificationContext("id", bookingId);
    const details = mapBooking(booking);
    const bank = {
      bankName: settings.bank_name,
      accountName: settings.bank_account_name,
      accountNumber: settings.bank_account_number,
      instructions: settings.bank_transfer_instructions,
    };

    await Promise.all([
      sendEmail({
        to: booking.customer_email,
        subject: `Booking pending approval — ${booking.booking_reference}`,
        html: bankTransferBookingReceivedEmail(details, bank),
        replyTo: settings.support_email,
        tag: "bank-transfer-customer",
      }),
      sendEmail({
        to: settings.support_email,
        subject: `Booking pending approval — ${booking.booking_reference}`,
        html: adminBookingEmail(details, { paymentStatus: "Pending bank transfer" }),
        replyTo: booking.customer_email,
        tag: "bank-transfer-admin",
      }),
    ]);
  });
}

export async function notifyBookingPaid(bookingId: string) {
  await safelyNotify("booking-paid", async () => {
    const { booking, settings } = await loadNotificationContext("id", bookingId);
    const details = mapBooking(booking);
    const customerNotificationEnabled =
      settings.preferences.send_receipts !== false ||
      settings.preferences.notify_booking_approved !== false;

    await Promise.all([
      customerNotificationEnabled
        ? sendEmail({
            to: booking.customer_email,
            subject: `Payment received and booking confirmed — ${booking.booking_reference}`,
            html: bookingConfirmedEmail(details),
            replyTo: settings.support_email,
            tag: "booking-confirmed-customer",
          })
        : Promise.resolve({ sent: false as const }),
      settings.preferences.notify_new_booking || settings.preferences.notify_payment_verified
        ? sendEmail({
            to: settings.support_email,
            subject: `Paid booking confirmed — ${booking.booking_reference}`,
            html: adminBookingEmail(details, { paymentStatus: "Paid" }),
            replyTo: booking.customer_email,
            tag: "paid-booking-admin",
          })
        : Promise.resolve({ sent: false as const }),
    ]);
  });
}

export async function notifyPaymentReceiptUploaded(bookingId: string) {
  await safelyNotify("payment-receipt-uploaded", async () => {
    const { booking, settings } = await loadNotificationContext("id", bookingId);
    if (settings.preferences.notify_payment_verified === false) return;

    const siteUrl = (
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.NEXT_PUBLIC_SITE_URL ??
      ""
    ).replace(/\/$/, "");
    const adminBookingUrl = `${siteUrl}/admin/bookings/${encodeURIComponent(booking.booking_reference)}`;

    await sendEmail({
      to: settings.support_email,
      subject: `Payment receipt uploaded — ${booking.booking_reference}`,
      html: paymentReceiptUploadedEmail(mapBooking(booking), adminBookingUrl),
      replyTo: booking.customer_email,
      tag: "payment-receipt-admin",
    });
  });
}

export async function notifyBookingCancelled(reference: string) {
  await safelyNotify("booking-cancelled", async () => {
    const { booking, settings } = await loadNotificationContext("booking_reference", reference);
    if (settings.preferences.notify_booking_cancelled === false) return;

    await sendEmail({
      to: booking.customer_email,
      subject: `Booking cancelled — ${booking.booking_reference}`,
      html: bookingCancelledEmail(mapBooking(booking)),
      replyTo: settings.support_email,
      tag: "booking-cancelled-customer",
    });
  });
}

export async function notifyBookingCompleted(reference: string) {
  await safelyNotify("booking-completed", async () => {
    const { booking, settings } = await loadNotificationContext("booking_reference", reference);
    await sendEmail({
      to: booking.customer_email,
      subject: `Thank you for visiting — ${booking.booking_reference}`,
      html: bookingCompletedEmail(mapBooking(booking)),
      replyTo: settings.support_email,
      tag: "booking-completed-customer",
    });
  });
}

async function loadNotificationContext(field: "id" | "booking_reference", value: string) {
  const supabase = createAdminClient();
  const [bookingResult, settingsResult] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "booking_reference, customer_name, customer_email, starts_at, ends_at, party_size, subtotal_amount, tax_rate, tax_amount, amount, currency, payment_method, pricing_period, spaces!inner(name, location)",
      )
      .eq(field, value)
      .single(),
    supabase
      .from("platform_settings")
      .select(
        "business_name, support_email, bank_name, bank_account_name, bank_account_number, bank_transfer_instructions, preferences",
      )
      .eq("id", true)
      .single(),
  ]);

  if (bookingResult.error) throw new Error(bookingResult.error.message);
  if (settingsResult.error) throw new Error(settingsResult.error.message);

  return {
    booking: bookingResult.data as unknown as BookingNotificationRow,
    settings: settingsResult.data as NotificationSettings,
  };
}

function mapBooking(booking: BookingNotificationRow): BookingEmailDetails {
  return {
    reference: booking.booking_reference,
    customerName: booking.customer_name,
    spaceName: booking.spaces.name,
    location: booking.spaces.location,
    startsAt: booking.starts_at,
    endsAt: booking.ends_at,
    subtotalAmount: Number(booking.subtotal_amount),
    taxRate: Number(booking.tax_rate),
    taxAmount: Number(booking.tax_amount),
    amount: Number(booking.amount),
    currency: booking.currency,
    paymentMethod: booking.payment_method,
    pricingPeriod: booking.pricing_period ?? undefined,
    partySize: booking.party_size,
  };
}

async function safelyNotify(tag: string, notification: () => Promise<void>) {
  try {
    await notification();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error";
    console.error(`[email:${tag}] Notification failed: ${message}`);
  }
}
