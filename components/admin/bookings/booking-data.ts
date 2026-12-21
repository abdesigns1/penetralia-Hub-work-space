import type { BookingStatus } from "@/types/booking";

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";
export interface AdminBooking {
  id: string;
  customer: { fullName: string; email: string; phone: string; company?: string };
  space: { name: string; category: string; location: string };
  schedule: { date: string; startsAt: string; endsAt: string; durationHours: number };
  partySize: number;
  amount: number;
  subtotalAmount: number;
  taxRate: number;
  taxAmount: number;
  overtimeRate: number;
  overtimeMinutes: number;
  overtimeAmount: number;
  overtimePaymentStatus?: PaymentStatus;
  payment: {
    status: PaymentStatus;
    reference?: string;
    paidAt?: string;
    method?: string;
    bookingMethod: "cash" | "paystack" | "bank_transfer";
    receiptUrl?: string;
    receiptName?: string;
    receiptUploadedAt?: string;
  };
  status: BookingStatus;
  purpose?: string;
  notes?: string;
  createdAt: string;
  createdDate: string;
}

export function formatBookingDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(`${value}T12:00:00+01:00`));
}
export function formatNaira(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}
