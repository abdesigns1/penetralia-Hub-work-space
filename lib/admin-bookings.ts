import "server-only";

import type { AdminBooking, PaymentStatus } from "@/components/admin/bookings/booking-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { BookingStatus } from "@/types/booking";

interface BookingRow {
  booking_reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_company: string | null;
  purpose: string | null;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  party_size: number;
  amount: number | string;
  subtotal_amount: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  overtime_rate: number | string;
  overtime_minutes: number;
  overtime_amount: number | string;
  status: BookingStatus;
  created_at: string;
  payment_method: "cash" | "paystack" | "bank_transfer";
  spaces: { name: string; category: string; location: string };
  payments: Array<{
    provider_reference: string;
    status: string;
    paid_at: string | null;
    payment_method: string | null;
    created_at: string;
    receipt_path: string | null;
    receipt_original_name: string | null;
    receipt_uploaded_at: string | null;
  }>;
}

type AdminBookingWithReceiptPath = AdminBooking & {
  payment: AdminBooking["payment"] & { receiptPath?: string };
};

const selection = `booking_reference, customer_name, customer_email, customer_phone, customer_company,
  purpose, notes, starts_at, ends_at, duration_minutes, party_size, amount, subtotal_amount, tax_rate, tax_amount,
  overtime_rate, overtime_minutes, overtime_amount, status, created_at, payment_method,
  spaces!inner(name, category, location), payments(provider_reference, status, paid_at, payment_method, created_at,
  receipt_path, receipt_original_name, receipt_uploaded_at)`;

const paymentSelection = `booking_reference, customer_name, customer_email, customer_phone, customer_company,
  purpose, notes, starts_at, ends_at, duration_minutes, party_size, amount, subtotal_amount, tax_rate, tax_amount,
  overtime_rate, overtime_minutes, overtime_amount, status, created_at, payment_method,
  spaces!inner(name, category, location), payments!inner(provider_reference, status, paid_at, payment_method, created_at,
  receipt_path, receipt_original_name, receipt_uploaded_at)`;

export async function getAdminBookings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(selection)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Unable to load bookings: ${error.message}`);
  return (data as unknown as BookingRow[]).map((row) => stripReceiptPath(mapBooking(row)));
}

export async function getAdminBooking(reference: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(selection)
    .eq("booking_reference", reference)
    .maybeSingle();
  if (error) throw new Error(`Unable to load booking: ${error.message}`);
  return data ? addReceiptUrl(mapBooking(data as unknown as BookingRow)) : null;
}

export async function getAdminPaymentBookings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(paymentSelection)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Unable to load payments: ${error.message}`);
  return Promise.all(
    (data as unknown as BookingRow[]).map((row) => addReceiptUrl(mapBooking(row))),
  );
}

function mapBooking(row: BookingRow): AdminBookingWithReceiptPath {
  const payments = [...(row.payments ?? [])].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  const payment = payments.find((item) => !item.provider_reference.startsWith("OVERTIME-"));
  const overtimePayment = payments.find((item) => item.provider_reference.startsWith("OVERTIME-"));
  const starts = new Date(row.starts_at);
  const ends = new Date(row.ends_at);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(starts);
  const time = (value: Date) =>
    new Intl.DateTimeFormat("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    }).format(value);
  return {
    id: row.booking_reference,
    customer: {
      fullName: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      company: row.customer_company ?? undefined,
    },
    space: row.spaces,
    schedule: {
      date,
      startsAt: time(starts),
      endsAt: time(ends),
      durationHours: row.duration_minutes / 60,
    },
    partySize: row.party_size,
    amount: Number(row.amount),
    subtotalAmount: Number(row.subtotal_amount),
    taxRate: Number(row.tax_rate),
    taxAmount: Number(row.tax_amount),
    overtimeRate: Number(row.overtime_rate),
    overtimeMinutes: row.overtime_minutes,
    overtimeAmount: Number(row.overtime_amount),
    overtimePaymentStatus: overtimePayment ? mapPaymentStatus(overtimePayment.status) : undefined,
    payment: {
      status: mapPaymentStatus(payment?.status),
      reference: payment?.provider_reference,
      paidAt: payment?.paid_at ? formatDateTime(payment.paid_at) : undefined,
      method: payment?.payment_method ?? undefined,
      bookingMethod: row.payment_method,
      receiptName: payment?.receipt_original_name ?? undefined,
      receiptUploadedAt: payment?.receipt_uploaded_at
        ? formatDateTime(payment.receipt_uploaded_at)
        : undefined,
      receiptPath: payment?.receipt_path ?? undefined,
    },
    status: row.status,
    purpose: row.purpose ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: formatDateTime(row.created_at),
    createdDate: formatLagosDate(row.created_at),
  };
}

async function addReceiptUrl(booking: AdminBookingWithReceiptPath): Promise<AdminBooking> {
  const receiptPath = booking.payment.receiptPath;
  if (!receiptPath) return stripReceiptPath(booking);

  const { data, error } = await createAdminClient()
    .storage.from("payment-receipts")
    .createSignedUrl(receiptPath, 10 * 60);
  if (error) return stripReceiptPath(booking);

  const cleanBooking = stripReceiptPath(booking);

  return {
    ...cleanBooking,
    payment: { ...cleanBooking.payment, receiptUrl: data.signedUrl },
  };
}

function stripReceiptPath(booking: AdminBookingWithReceiptPath): AdminBooking {
  const payment = { ...booking.payment };
  delete payment.receiptPath;
  return { ...booking, payment };
}

function formatLagosDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(value));
}

function mapPaymentStatus(status?: string): PaymentStatus {
  if (status === "success") return "paid";
  if (status === "refunded" || status === "reversed") return "refunded";
  if (status === "failed") return "failed";
  return "pending";
}
function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}
