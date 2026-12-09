"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  Download,
  ReceiptText,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BookingStatus } from "@/types/booking";

import {
  formatBookingDate,
  formatNaira,
  type AdminBooking,
  type PaymentStatus,
} from "./booking-data";
import { BookingStatusBadge, PaymentStatusBadge } from "./booking-status";

type BookingTab = "all" | "pending" | BookingStatus;

const tabs: ReadonlyArray<{ label: string; value: BookingTab }> = [
  { label: "All Bookings", value: "all" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Pending", value: "pending" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Completed", value: "completed" },
  { label: "Expired", value: "expired" },
];

export function BookingsList({ bookings }: { bookings: AdminBooking[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<BookingTab>("all");
  const [query, setQuery] = useState("");
  const [space, setSpace] = useState("all");
  const [bookingStatus, setBookingStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");

  const filteredBookings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesTab =
        tab === "all" ||
        (tab === "pending"
          ? ["pending_payment", "pending_confirmation"].includes(booking.status)
          : booking.status === tab);
      const matchesSearch =
        !normalizedQuery ||
        booking.id.toLowerCase().includes(normalizedQuery) ||
        booking.customer.fullName.toLowerCase().includes(normalizedQuery) ||
        booking.customer.email.toLowerCase().includes(normalizedQuery);
      const matchesSpace = space === "all" || booking.space.name === space;
      const matchesBookingStatus = bookingStatus === "all" || booking.status === bookingStatus;
      const matchesPaymentStatus =
        paymentStatus === "all" || booking.payment.status === paymentStatus;
      return (
        matchesTab && matchesSearch && matchesSpace && matchesBookingStatus && matchesPaymentStatus
      );
    });
  }, [bookingStatus, bookings, paymentStatus, query, space, tab]);

  const metrics = [
    {
      label: "Total",
      value: String(bookings.length),
      note: "All records",
      icon: ReceiptText,
      tone: "neutral",
    },
    {
      label: "Confirmed",
      value: String(bookings.filter((item) => item.status === "confirmed").length),
      note: "Active",
      icon: CheckCircle2,
      tone: "success",
    },
    {
      label: "Pending",
      value: String(
        bookings.filter((item) => ["pending_payment", "pending_confirmation"].includes(item.status))
          .length,
      ),
      note: "Awaiting payment or confirmation",
      icon: Clock3,
      tone: "warning",
    },
    {
      label: "Today",
      value: String(
        bookings.filter(
          (item) =>
            item.schedule.date ===
            new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date()),
        ).length,
      ),
      note: "Scheduled today",
      icon: CalendarDays,
      tone: "primary",
    },
    {
      label: "Cancelled",
      value: String(bookings.filter((item) => item.status === "cancelled").length),
      note: "Cancelled records",
      icon: CircleX,
      tone: "danger",
    },
  ] as const;

  const hasFilters =
    Boolean(query) || space !== "all" || bookingStatus !== "all" || paymentStatus !== "all";

  function clearFilters() {
    setQuery("");
    setSpace("all");
    setBookingStatus("all");
    setPaymentStatus("all");
  }

  function exportBookings() {
    const headings = [
      "Booking ID",
      "Customer",
      "Email",
      "Space",
      "Date",
      "Amount",
      "Payment",
      "Status",
    ];
    const rows = filteredBookings.map((booking) => [
      booking.id,
      booking.customer.fullName,
      booking.customer.email,
      booking.space.name,
      booking.schedule.date,
      booking.amount,
      booking.payment.status,
      booking.status,
    ]);
    const csv = [headings, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "penetralia-bookings.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8 lg:px-8">
      <header className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.04em]">Bookings</h1>
          <p className="text-brand-brown/65 mt-2 max-w-xl text-sm leading-6">
            Manage workspace bookings, customer reservations, payments, and booking activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="bg-white" onClick={exportBookings}>
            <Download /> Export Bookings
          </Button>
        </div>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className="border-brand-brown/10 mt-8 overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-brand-brown/10 overflow-x-auto border-b px-4 sm:px-6">
          <div className="flex min-w-max gap-7">
            {tabs.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={`border-b-2 py-4 text-sm transition ${tab === item.value ? "border-[#8b6c00] font-semibold text-[#806300]" : "text-brand-brown/70 hover:text-brand-black border-transparent"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-brand-brown/10 border-b bg-[#fcfbf8] p-4 sm:p-5">
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
            <label className="relative">
              <span className="sr-only">Search bookings</span>
              <Search className="text-brand-brown/45 absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="border-brand-brown/20 focus:border-brand-yellow h-10 w-full rounded-md border bg-white pr-3 pl-10 text-sm outline-none"
                placeholder="Search ID, customer, email..."
              />
            </label>
            <FilterSelect label="Space" value={space} onChange={setSpace}>
              <option value="all">All Spaces</option>
              {[...new Set(bookings.map((booking) => booking.space.name))].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </FilterSelect>
            <FilterSelect label="Booking status" value={bookingStatus} onChange={setBookingStatus}>
              <option value="all">Booking Status</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending_payment">Pending Payment</option>
              <option value="pending_confirmation">Awaiting Payment Confirmation</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
              <option value="expired">Expired</option>
            </FilterSelect>
            <FilterSelect label="Payment status" value={paymentStatus} onChange={setPaymentStatus}>
              <option value="all">Payment Status</option>
              {(["paid", "pending", "failed", "refunded"] as PaymentStatus[]).map((status) => (
                <option key={status} value={status} className="capitalize">
                  {status[0].toUpperCase() + status.slice(1)}
                </option>
              ))}
            </FilterSelect>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="px-2 text-xs font-medium text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-sm">
            <thead className="text-brand-brown/75 bg-[#fcfbf8] text-[11px] font-semibold tracking-wide uppercase">
              <tr>
                <th className="px-6 py-4">Booking ID</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Space</th>
                <th className="px-5 py-4">Schedule</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-brand-brown/10 divide-y">
              {filteredBookings.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  onOpen={() => router.push(`/admin/bookings/${booking.id}`)}
                />
              ))}
            </tbody>
          </table>
          {filteredBookings.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Search className="text-brand-brown/25 mx-auto size-8" />
              <p className="mt-3 text-sm font-semibold">No matching bookings</p>
              <p className="text-brand-brown/50 mt-1 text-xs">Try adjusting the active filters.</p>
            </div>
          ) : null}
        </div>

        <footer className="text-brand-brown/55 border-brand-brown/10 flex flex-col gap-4 border-t px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            Showing {filteredBookings.length} of {bookings.length} entries
          </p>
        </footer>
      </section>
    </main>
  );
}

type Metric = {
  label: string;
  value: string;
  note: string;
  icon: typeof ReceiptText;
  tone: "neutral" | "success" | "warning" | "primary" | "danger";
};

function MetricCard({ label, value, note, icon: Icon, tone }: Metric) {
  const tones = {
    neutral: "bg-[#f4e7de] text-brand-brown",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    primary: "bg-brand-yellow text-brand-brown",
    danger: "bg-red-100 text-red-700",
  };
  const noteTones = {
    neutral: "text-brand-brown/55",
    success: "text-emerald-700",
    warning: "text-amber-700",
    primary: "text-brand-brown/55",
    danger: "text-red-700",
  };
  return (
    <article className="border-brand-brown/10 rounded-2xl border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
        <span className="text-[10px] font-semibold tracking-wide uppercase">{label}</span>
      </div>
      <p className="mt-4 text-3xl font-semibold">{value}</p>
      <p className={`mt-1 text-xs ${noteTones[tone]}`}>{note}</p>
    </article>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-brand-brown/20 focus:border-brand-yellow h-10 w-full rounded-md border bg-white px-3 text-sm outline-none"
      >
        {children}
      </select>
    </label>
  );
}

function BookingRow({ booking, onOpen }: { booking: AdminBooking; onOpen: () => void }) {
  return (
    <tr
      className="hover:bg-brand-yellow/[0.035] focus-within:bg-brand-yellow/[0.05] cursor-pointer transition"
      onClick={onOpen}
    >
      <td className="px-6 py-5">
        <Link href={`/admin/bookings/${booking.id}`} className="font-medium hover:underline">
          {booking.id}
        </Link>
        <span className="text-brand-brown/45 mt-1 block text-[11px]">
          {formatBookingDate(booking.schedule.date)}
        </span>
      </td>
      <td className="px-5 py-5">
        <span className="font-medium">{booking.customer.fullName}</span>
        <span className="text-brand-brown/50 mt-1 block text-xs">{booking.customer.email}</span>
      </td>
      <td className="text-brand-brown/75 px-5 py-5">{booking.space.name}</td>
      <td className="px-5 py-5">
        <span>{formatBookingDate(booking.schedule.date)}</span>
        <span className="text-brand-brown/50 mt-1 block text-xs">
          {booking.schedule.startsAt} – {booking.schedule.endsAt} ({booking.schedule.durationHours}
          h)
        </span>
      </td>
      <td className="px-5 py-5 font-medium">{formatNaira(booking.amount)}</td>
      <td className="px-5 py-5">
        <PaymentStatusBadge status={booking.payment.status} />
      </td>
      <td className="px-5 py-5">
        <BookingStatusBadge status={booking.status} />
      </td>
      <td className="px-5 py-5">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="bg-white text-xs"
          onClick={(event) => event.stopPropagation()}
        >
          <Link href={`/admin/bookings/${booking.id}`}>View Booking Details</Link>
        </Button>
      </td>
    </tr>
  );
}
