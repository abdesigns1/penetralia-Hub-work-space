import "server-only";

import type { AdminBooking, PaymentStatus } from "@/components/admin/bookings/booking-data";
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
  amount: number | string;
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
  }>;
}

const selection = `booking_reference, customer_name, customer_email, customer_phone, customer_company,
  purpose, notes, starts_at, ends_at, duration_minutes, amount, status, created_at, payment_method,
  spaces!inner(name, category, location), payments(provider_reference, status, paid_at, payment_method, created_at)`;

const paymentSelection = `booking_reference, customer_name, customer_email, customer_phone, customer_company,
  purpose, notes, starts_at, ends_at, duration_minutes, amount, status, created_at, payment_method,
  spaces!inner(name, category, location), payments!inner(provider_reference, status, paid_at, payment_method, created_at)`;

export async function getAdminBookings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(selection)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Unable to load bookings: ${error.message}`);
  return (data as unknown as BookingRow[]).map(mapBooking);
}

export async function getAdminBooking(reference: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(selection)
    .eq("booking_reference", reference)
    .maybeSingle();
  if (error) throw new Error(`Unable to load booking: ${error.message}`);
  return data ? mapBooking(data as unknown as BookingRow) : null;
}

export async function getAdminPaymentBookings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(paymentSelection)
    .order("created_at", { referencedTable: "payments", ascending: false });
  if (error) throw new Error(`Unable to load payments: ${error.message}`);
  return (data as unknown as BookingRow[]).map(mapBooking);
}

function mapBooking(row: BookingRow): AdminBooking {
  const payment = [...(row.payments ?? [])].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )[0];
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
    amount: Number(row.amount),
    payment: {
      status: mapPaymentStatus(payment?.status),
      reference: payment?.provider_reference,
      paidAt: payment?.paid_at ? formatDateTime(payment.paid_at) : undefined,
      method: payment?.payment_method ?? undefined,
      bookingMethod: row.payment_method,
    },
    status: row.status,
    purpose: row.purpose ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: formatDateTime(row.created_at),
    createdDate: formatLagosDate(row.created_at),
  };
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
