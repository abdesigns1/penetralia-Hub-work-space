"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";

import { formatNaira, type AdminBooking, type PaymentStatus } from "../bookings/booking-data";
import { PaymentStatusBadge } from "../bookings/booking-status";
import { MarkManualPaymentPaidButton } from "./mark-manual-payment-paid-button";

export function PaymentsPage({ bookings }: { bookings: AdminBooking[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | PaymentStatus>("all");
  const [refreshing, startRefresh] = useTransition();
  const router = useRouter();

  useEffect(() => {
    const refreshPayments = () => startRefresh(() => router.refresh());
    const interval = window.setInterval(refreshPayments, 30_000);
    window.addEventListener("focus", refreshPayments);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshPayments);
    };
  }, [router]);

  const transactions = useMemo(() => {
    const search = query.toLowerCase().trim();
    return bookings.filter((booking) => {
      const matchesSearch =
        !search ||
        booking.id.toLowerCase().includes(search) ||
        booking.customer.fullName.toLowerCase().includes(search) ||
        booking.payment.reference?.toLowerCase().includes(search);
      return (
        Boolean(booking.payment.reference) &&
        matchesSearch &&
        (status === "all" || booking.payment.status === status)
      );
    });
  }, [bookings, query, status]);

  const paid = bookings.filter((item) => item.payment.status === "paid");
  const pending = bookings.filter(
    (item) => item.payment.reference && item.payment.status === "pending",
  );
  const refunded = bookings.filter((item) => item.payment.status === "refunded");
  const paymentMetrics = [
    {
      label: "Total Revenue",
      value: formatNaira(paid.reduce((sum, item) => sum + item.amount, 0)),
      note: "All successful payments",
      icon: Banknote,
      color: "text-[#806300] bg-brand-yellow/15",
    },
    {
      label: "Successful",
      value: formatNaira(paid.reduce((sum, item) => sum + item.amount, 0)),
      note: `${paid.length} transactions`,
      icon: CheckCircle2,
      color: "text-emerald-700 bg-emerald-100",
    },
    {
      label: "Pending",
      value: formatNaira(pending.reduce((sum, item) => sum + item.amount, 0)),
      note: `${pending.length} transactions`,
      icon: Clock3,
      color: "text-amber-700 bg-amber-100",
    },
    {
      label: "Refunded",
      value: formatNaira(refunded.reduce((sum, item) => sum + item.amount, 0)),
      note: `${refunded.length} transactions`,
      icon: RotateCcw,
      color: "text-blue-700 bg-blue-100",
    },
  ] as const;

  function exportPayments() {
    const rows = transactions.map((booking) => [
      booking.payment.reference,
      booking.id,
      booking.customer.fullName,
      booking.amount,
      booking.payment.status,
    ]);
    const csv = [["Reference", "Booking", "Customer", "Amount", "Status"], ...rows]
      .map((row) => row.map((cell) => `"${cell ?? ""}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "penetralia-payments.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8">
      <AdminPageHeader
        title="Payments"
        description="Track bank transfers, cash payments, payment statuses, refunds, and revenue."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="bg-white"
              disabled={refreshing}
              onClick={() => startRefresh(() => router.refresh())}
            >
              <RefreshCw className={refreshing ? "animate-spin" : undefined} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </Button>
            <Button variant="outline" className="bg-white" onClick={exportPayments}>
              <Download /> Export Payments
            </Button>
          </div>
        }
      />

      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {paymentMetrics.map(({ label, value, note, icon: Icon, color }) => (
          <article
            key={label}
            className="border-brand-brown/10 rounded-2xl border bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="admin-label text-brand-brown/60">{label}</p>
                <p className="mt-4 text-2xl font-semibold">{value}</p>
                <p className="text-brand-brown/50 mt-1 text-xs">{note}</p>
              </div>
              <span className={`grid size-10 place-items-center rounded-xl ${color}`}>
                <Icon className="size-5" />
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="border-brand-brown/10 mt-7 overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-brand-brown/10 flex flex-col gap-3 border-b bg-[#fcfbf8] p-5 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search transactions</span>
            <Search className="text-brand-brown/40 absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="border-brand-brown/20 focus:border-brand-yellow h-10 w-full rounded-md border bg-white pr-3 pl-10 text-sm outline-none"
              placeholder="Search reference, booking, customer..."
            />
          </label>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as "all" | PaymentStatus)}
            className="border-brand-brown/20 focus:border-brand-yellow h-10 rounded-md border bg-white px-3 text-sm outline-none"
          >
            <option value="all">All payment statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="text-brand-brown/65 bg-[#fcfbf8] text-[11px] tracking-wide uppercase">
              <tr>
                {[
                  "Transaction",
                  "Customer",
                  "Booking",
                  "Date",
                  "Amount",
                  "Status",
                  "Receipt",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-6 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-brand-brown/10 divide-y">
              {transactions.map((booking) => (
                <tr key={booking.id} className="hover:bg-brand-yellow/[0.03]">
                  <td className="px-6 py-5">
                    <p className="font-medium">{booking.payment.reference ?? "Not generated"}</p>
                    <p className="text-brand-brown/45 mt-1 text-xs">
                      {paymentMethodLabel(booking.payment.bookingMethod)}
                    </p>
                  </td>
                  <td className="px-6 py-5">
                    <p>{booking.customer.fullName}</p>
                    <p className="text-brand-brown/45 mt-1 text-xs">{booking.customer.email}</p>
                  </td>
                  <td className="px-6 py-5 font-medium">{booking.id}</td>
                  <td className="text-brand-brown/60 px-6 py-5">
                    {booking.payment.paidAt ?? booking.createdAt}
                  </td>
                  <td className="px-6 py-5 font-semibold">{formatNaira(booking.amount)}</td>
                  <td className="px-6 py-5">
                    <PaymentStatusBadge status={booking.payment.status} />
                  </td>
                  <td className="px-6 py-5">
                    {booking.payment.receiptUrl ? (
                      <Button asChild variant="outline" size="sm" className="bg-white text-xs">
                        <a href={booking.payment.receiptUrl} target="_blank" rel="noreferrer">
                          <ExternalLink /> View receipt
                        </a>
                      </Button>
                    ) : booking.payment.bookingMethod === "bank_transfer" ? (
                      <span className="text-brand-brown/45 text-xs">Awaiting upload</span>
                    ) : (
                      <span className="text-brand-brown/35 text-xs">Not required</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      {["cash", "bank_transfer"].includes(booking.payment.bookingMethod) &&
                      booking.payment.status === "pending" &&
                      booking.status === "pending_confirmation" &&
                      (booking.payment.bookingMethod !== "bank_transfer" ||
                        Boolean(booking.payment.receiptUploadedAt)) ? (
                        <MarkManualPaymentPaidButton
                          bookingReference={booking.id}
                          customerName={booking.customer.fullName}
                          amountLabel={formatNaira(booking.amount)}
                          paymentLabel={paymentMethodLabel(booking.payment.bookingMethod)}
                        />
                      ) : null}
                      <Button asChild variant="outline" size="sm" className="bg-white text-xs">
                        <Link href={`/admin/bookings/${booking.id}`}>View booking</Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <p className="font-semibold">No payment records yet</p>
                    <p className="text-brand-brown/45 mt-2 text-xs">
                      Bank transfer and cash transactions will appear here after a customer books.
                    </p>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <footer className="text-brand-brown/50 border-brand-brown/10 border-t px-6 py-4 text-xs">
          Showing {transactions.length} transactions
        </footer>
      </section>
    </main>
  );
}

function paymentMethodLabel(method: AdminBooking["payment"]["bookingMethod"]) {
  if (method === "cash") return "Cash";
  if (method === "bank_transfer") return "Bank transfer";
  return "Paystack";
}
