"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  DoorOpen,
  ExternalLink,
  FileCheck2,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  UserRound,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  checkoutBooking,
  markOvertimePaymentPaid,
  updateBookingStatus,
} from "@/app/admin/(protected)/bookings/actions";
import type { BookingStatus } from "@/types/booking";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { formatBookingDate, formatNaira, type AdminBooking } from "./booking-data";
import { BookingStatusBadge, PaymentStatusBadge } from "./booking-status";

export function BookingDetails({ booking }: { booking: AdminBooking }) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function approveBooking() {
    startTransition(async () => {
      const result = await updateBookingStatus(booking.id, "confirmed");
      setNotice(result.message);
      if (result.ok) {
        setStatus("confirmed");
        router.refresh();
      }
    });
  }

  function cancelBooking() {
    if (!window.confirm("Cancel this booking? This action should notify the customer.")) return;
    startTransition(async () => {
      const result = await updateBookingStatus(booking.id, "cancelled");
      setNotice(result.message);
      if (result.ok) {
        setStatus("cancelled");
        router.refresh();
      }
    });
  }

  function confirmCheckout() {
    startTransition(async () => {
      const result = await checkoutBooking(booking.id);
      setNotice(result.message);
      if (result.ok) {
        setStatus("completed");
        setCheckoutDialogOpen(false);
        router.refresh();
      }
    });
  }

  function confirmOvertimePayment() {
    startTransition(async () => {
      const result = await markOvertimePaymentPaid(booking.id);
      setNotice(result.message);
      if (result.ok) router.refresh();
    });
  }

  const manualPayment = ["cash", "bank_transfer"].includes(booking.payment.bookingMethod);
  const paymentLabel =
    booking.payment.bookingMethod === "cash"
      ? "Cash"
      : booking.payment.bookingMethod === "bank_transfer"
        ? "Bank transfer"
        : "Paystack";
  const receiptRequired = booking.payment.bookingMethod === "bank_transfer";
  const receiptSubmitted = Boolean(booking.payment.receiptUploadedAt);
  const canApprove =
    status === "pending_confirmation" && manualPayment && (!receiptRequired || receiptSubmitted);
  const canCancel = !["cancelled", "completed", "expired"].includes(status);
  const canCheckout = status === "confirmed";
  const canMarkOvertimePaid =
    status === "completed" &&
    booking.overtimeAmount > 0 &&
    booking.overtimePaymentStatus === "pending";

  return (
    <main className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8 lg:px-10">
      <Link
        href="/admin/bookings"
        className="text-brand-brown/55 hover:text-brand-black inline-flex items-center gap-2 text-xs font-semibold transition"
      >
        <ArrowLeft className="size-4" /> Back to bookings
      </Link>

      <header className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-[-0.04em]">Booking Details</h1>
            <BookingStatusBadge status={status} />
          </div>
          <p className="text-brand-brown/55 mt-2 text-sm">
            Reference <span className="text-brand-black font-semibold">{booking.id}</span> · Created{" "}
            {booking.createdAt}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canCheckout ? (
            <Button
              className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
              onClick={() => setCheckoutDialogOpen(true)}
              disabled={pending}
            >
              <DoorOpen /> Check Out Guest
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              variant="outline"
              className="border-red-200 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
              onClick={cancelBooking}
              disabled={pending}
            >
              <XCircle /> Cancel Booking
            </Button>
          ) : null}
          {canApprove ? (
            <Button
              className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
              onClick={approveBooking}
              disabled={pending}
            >
              <CheckCircle2 /> Mark Payment as Paid
            </Button>
          ) : null}
        </div>
      </header>

      {notice ? (
        <div
          className="border-brand-yellow/40 bg-brand-yellow/10 mt-6 rounded-lg border px-4 py-3 text-sm"
          role="status"
        >
          {notice}
        </div>
      ) : null}

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <DetailSection title="Customer Information" icon={UserRound}>
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Full name" value={booking.customer.fullName} />
              <DetailItem label="Company" value={booking.customer.company ?? "Not provided"} />
              <DetailItem
                label="Email address"
                value={booking.customer.email}
                icon={Mail}
                href={`mailto:${booking.customer.email}`}
              />
              <DetailItem
                label="Phone number"
                value={booking.customer.phone}
                icon={Phone}
                href={`tel:${booking.customer.phone}`}
              />
            </div>
          </DetailSection>

          <DetailSection title="Reservation Details" icon={CalendarDays}>
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Space" value={booking.space.name} icon={Building2} />
              <DetailItem label="Category" value={booking.space.category} />
              <DetailItem
                label="Booking date"
                value={formatBookingDate(booking.schedule.date)}
                icon={CalendarDays}
              />
              <DetailItem
                label="Time"
                value={`${booking.schedule.startsAt} – ${booking.schedule.endsAt}`}
                icon={Clock3}
              />
              <DetailItem
                label="Duration"
                value={`${booking.schedule.durationHours} ${booking.schedule.durationHours === 1 ? "hour" : "hours"}`}
              />
              <DetailItem
                label="Guests"
                value={`${booking.partySize} ${booking.partySize === 1 ? "guest" : "guests"}`}
              />
              <DetailItem label="Location" value={booking.space.location} icon={MapPin} />
            </div>
          </DetailSection>

          <DetailSection title="Client Request" icon={ReceiptText}>
            <div className="space-y-5">
              <DetailItem label="Purpose of booking" value={booking.purpose ?? "Not provided"} />
              <DetailItem
                label="Additional notes"
                value={booking.notes ?? "No additional notes were provided."}
                multiline
              />
            </div>
          </DetailSection>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24">
          <section className="border-brand-brown/10 overflow-hidden rounded-2xl border bg-white shadow-sm">
            <div className="border-brand-brown/10 flex items-center gap-3 border-b px-5 py-4">
              <CreditCard className="size-5 text-[#8b6c00]" />
              <h2 className="font-semibold">Payment Summary</h2>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-brand-brown/55 text-xs">Payment status</span>
                <PaymentStatusBadge status={booking.payment.status} />
              </div>
              <div className="mt-6 space-y-4 text-sm">
                <SummaryRow label="Space rate" value={formatNaira(booking.subtotalAmount)} />
                <SummaryRow
                  label={`VAT (${booking.taxRate}%)`}
                  value={formatNaira(booking.taxAmount)}
                />
                {booking.overtimeAmount > 0 ? (
                  <SummaryRow
                    label={`Overtime (${booking.overtimeMinutes} minutes)`}
                    value={formatNaira(booking.overtimeAmount)}
                  />
                ) : null}
                <div className="bg-brand-brown/10 h-px" />
                <SummaryRow
                  label={booking.overtimeAmount > 0 ? "Grand total" : "Total"}
                  value={formatNaira(booking.amount + booking.overtimeAmount)}
                  strong
                />
              </div>
              <dl className="bg-brand-cream mt-6 space-y-3 rounded-lg p-4 text-xs">
                <PaymentFact
                  label="Reference"
                  value={booking.payment.reference ?? "Not generated"}
                />
                <PaymentFact label="Payment method" value={paymentLabel} />
                <PaymentFact label="Paid at" value={booking.payment.paidAt ?? "Awaiting payment"} />
              </dl>
              {receiptRequired ? (
                <div className="border-brand-brown/10 mt-4 rounded-lg border p-4">
                  <div className="flex items-start gap-3">
                    <FileCheck2 className="mt-0.5 size-5 shrink-0 text-[#806300]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {receiptSubmitted ? "Payment receipt uploaded" : "Awaiting payment receipt"}
                      </p>
                      {receiptSubmitted ? (
                        <p className="text-brand-brown/50 mt-1 truncate text-xs">
                          {booking.payment.receiptName ?? "Receipt"} ·{" "}
                          {booking.payment.receiptUploadedAt}
                        </p>
                      ) : (
                        <p className="text-brand-brown/50 mt-1 text-xs leading-5">
                          The customer must upload a receipt before this payment can be approved.
                        </p>
                      )}
                    </div>
                  </div>
                  {booking.payment.receiptUrl ? (
                    <Button asChild variant="outline" size="sm" className="mt-3 w-full bg-white">
                      <a href={booking.payment.receiptUrl} target="_blank" rel="noreferrer">
                        <ExternalLink /> View uploaded receipt
                      </a>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          <section className="border-brand-brown/10 rounded-2xl border bg-white p-5 shadow-sm">
            <p className="admin-label">Booking Management</p>
            <p className="text-brand-brown/55 mt-3 text-xs leading-5">
              Approval confirms the reservation. Cancellation should preserve the payment record and
              trigger the customer notification workflow.
            </p>
            <div className="mt-5 grid gap-3">
              {canCheckout ? (
                <Button
                  className="bg-brand-yellow text-brand-black w-full hover:bg-[#dfb20e]"
                  onClick={() => setCheckoutDialogOpen(true)}
                  disabled={pending}
                >
                  <DoorOpen /> Check Out Guest
                </Button>
              ) : null}
              {canApprove ? (
                <Button
                  className="bg-brand-yellow text-brand-black w-full hover:bg-[#dfb20e]"
                  onClick={approveBooking}
                  disabled={pending}
                >
                  <CheckCircle2 /> Mark Payment as Paid
                </Button>
              ) : null}
              {canMarkOvertimePaid ? (
                <Button
                  className="bg-brand-yellow text-brand-black w-full hover:bg-[#dfb20e]"
                  onClick={confirmOvertimePayment}
                  disabled={pending}
                >
                  <CheckCircle2 /> Mark Overtime as Paid
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  variant="outline"
                  className="w-full border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                  onClick={cancelBooking}
                  disabled={pending}
                >
                  <XCircle /> Cancel Booking
                </Button>
              ) : null}
              {!canApprove && !canCancel && !canCheckout && !canMarkOvertimePaid ? (
                <p className="bg-brand-cream text-brand-brown/55 rounded-md px-3 py-3 text-center text-xs">
                  No actions are available for this booking.
                </p>
              ) : null}
            </div>
          </section>
        </aside>
      </div>

      <Dialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-md">
          <div className="p-6 sm:p-7">
            <DialogHeader>
              <div className="bg-brand-yellow/20 mb-3 flex size-11 items-center justify-center rounded-full">
                <DoorOpen className="size-5 text-[#806300]" />
              </div>
              <DialogTitle className="text-2xl tracking-[-0.03em]">Check out guest?</DialogTitle>
              <DialogDescription className="text-brand-brown/60 pt-1 leading-6">
                This will complete booking {booking.id} and immediately make the space available for
                new bookings on {formatBookingDate(booking.schedule.date)}.
              </DialogDescription>
            </DialogHeader>
          </div>
          <DialogFooter className="border-brand-brown/10 bg-brand-cream/60 border-t px-6 py-4 sm:px-7">
            <DialogClose asChild>
              <Button variant="outline" disabled={pending}>
                Keep Booking Active
              </Button>
            </DialogClose>
            <Button
              className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
              onClick={confirmCheckout}
              disabled={pending}
            >
              <DoorOpen /> {pending ? "Checking Out..." : "Confirm Checkout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function DetailSection({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof UserRound;
  children: React.ReactNode;
}) {
  return (
    <section className="border-brand-brown/10 overflow-hidden rounded-2xl border bg-white shadow-sm">
      <header className="border-brand-brown/10 flex items-center gap-3 border-b px-5 py-4 sm:px-6">
        <Icon className="size-5 text-[#8b6c00]" />
        <h2 className="font-semibold">{title}</h2>
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function DetailItem({
  label,
  value,
  icon: Icon,
  href,
  multiline = false,
}: {
  label: string;
  value: string;
  icon?: typeof UserRound;
  href?: string;
  multiline?: boolean;
}) {
  const content = (
    <span
      className={`flex items-start gap-2 text-sm font-medium ${multiline ? "text-brand-brown/75 max-w-2xl leading-6 font-normal" : ""}`}
    >
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0 text-[#8b6c00]" /> : null}
      {value}
    </span>
  );
  return (
    <div>
      <p className="admin-label text-brand-brown/45 mb-2">{label}</p>
      {href ? (
        <a href={href} className="hover:text-[#806300] hover:underline">
          {content}
        </a>
      ) : (
        content
      )}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-4 ${strong ? "text-base font-semibold" : "text-brand-brown/60"}`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function PaymentFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-brand-brown/50">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
