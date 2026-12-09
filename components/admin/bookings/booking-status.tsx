import type { BookingStatus } from "@/types/booking";

import type { PaymentStatus } from "./booking-data";

const bookingStatusConfig: Record<BookingStatus, { label: string; className: string }> = {
  confirmed: { label: "Confirmed", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  pending_payment: {
    label: "Pending Payment",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  pending_confirmation: {
    label: "Awaiting Payment Confirmation",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  cancelled: { label: "Cancelled", className: "border-red-200 bg-red-50 text-red-700" },
  expired: { label: "Expired", className: "border-stone-300 bg-stone-100 text-stone-600" },
  completed: { label: "Completed", className: "border-blue-200 bg-blue-50 text-blue-700" },
};

const paymentStatusConfig: Record<PaymentStatus, { label: string; className: string }> = {
  paid: { label: "Paid", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  pending: { label: "Pending", className: "border-amber-200 bg-amber-50 text-amber-700" },
  failed: { label: "Failed", className: "border-red-200 bg-red-50 text-red-700" },
  refunded: { label: "Refunded", className: "border-blue-200 bg-blue-50 text-blue-700" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const config = bookingStatusConfig[status];
  return <StatusBadge {...config} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const config = paymentStatusConfig[status];
  return <StatusBadge {...config} />;
}

function StatusBadge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${className}`}
    >
      <span className="size-1.5 rounded-full bg-current" /> {label}
    </span>
  );
}
