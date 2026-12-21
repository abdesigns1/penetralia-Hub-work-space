import { connection } from "next/server";
import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { BookingSlipActions } from "@/components/booking/booking-slip-actions";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";
export default async function BookingSuccessPage({
  params,
}: PageProps<"/booking/[reference]/success">) {
  await connection();
  const { reference } = await params;
  const decoded = decodeURIComponent(reference);
  const { data: booking } = await createAdminClient()
    .from("bookings")
    .select(
      "booking_reference,customer_name,customer_email,starts_at,ends_at,duration_minutes,party_size,subtotal_amount,tax_rate,tax_amount,amount,overtime_minutes,overtime_amount,currency,status,payment_method,spaces(name,location),payments(status,paid_at,receipt_uploaded_at)",
    )
    .eq("booking_reference", decoded)
    .maybeSingle();
  if (!booking) notFound();
  const cash = booking.payment_method === "cash";
  const bankTransfer = booking.payment_method === "bank_transfer";
  const manualPayment = cash || bankTransfer;
  const confirmed = ["confirmed", "completed"].includes(booking.status);
  const space = booking.spaces as unknown as { name: string; location: string };
  const payment = (
    booking.payments as Array<{
      status: string;
      paid_at: string | null;
      receipt_uploaded_at: string | null;
    }>
  )[0];
  if (bankTransfer && !confirmed && !payment?.receipt_uploaded_at) {
    redirect(`/booking/${encodeURIComponent(booking.booking_reference)}/payment`);
  }
  const paymentStatus = payment?.status === "success" ? "Paid" : "Pending verification";
  return (
    <main className="bg-brand-cream min-h-screen print:bg-white">
      <div className="print:hidden">
        <SiteHeader appearance="light" />
      </div>
      <section className="section-shell py-16 text-center print:py-0">
        <div className="print:hidden">
          {confirmed ? (
            <CheckCircle2 className="mx-auto size-14 text-emerald-600" />
          ) : (
            <Clock3 className="mx-auto size-14 text-amber-600" />
          )}
          <p className="eyebrow text-brand-yellow mt-7">
            {confirmed ? "Booking confirmed" : "Booking received"}
          </p>
          <h1 className="mt-4 text-4xl font-semibold">
            {confirmed ? "Your space is booked." : "Payment pending confirmation."}
          </h1>
          <p className="text-brand-brown/60 mx-auto mt-5 max-w-xl leading-7">
            {manualPayment && !confirmed
              ? `Your time has been reserved. An administrator will confirm the booking after verifying your ${bankTransfer ? "bank transfer" : "cash payment"}.`
              : "Your online payment was verified and the booking was confirmed automatically."}
          </p>
        </div>
        <article
          id="booking-ticket"
          className="border-brand-brown/15 mx-auto mt-10 max-w-3xl rounded-2xl border bg-white p-7 text-left shadow-sm print:mt-0 print:max-w-none print:border-0 print:shadow-none"
        >
          <header className="border-brand-brown/10 border-b pb-5">
            <p className="text-xs font-bold tracking-[.18em] text-[#806300] uppercase">
              The Penetralia Hub
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Booking Ticket</h2>
            <p className="text-brand-brown/55 mt-1 text-sm">
              Reference: <strong>{booking.booking_reference}</strong>
            </p>
          </header>
          {!confirmed ? (
            <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <strong className="block">Pending confirmation</strong>
              <span className="mt-1 block">
                This ticket is not proof of payment. Your uploaded receipt is awaiting administrator
                verification.
              </span>
            </div>
          ) : null}
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <Fact label="Customer" value={booking.customer_name} />
            <Fact label="Email" value={booking.customer_email} />
            <Fact label="Space" value={space.name} />
            <Fact label="Location" value={space.location} />
            <Fact label="Starts" value={formatDate(booking.starts_at)} />
            <Fact label="Ends" value={formatDate(booking.ends_at)} />
            <Fact
              label="Duration"
              value={`${booking.duration_minutes / 60} hour${booking.duration_minutes === 60 ? "" : "s"}`}
            />
            <Fact
              label="Guests"
              value={`${booking.party_size} ${booking.party_size === 1 ? "guest" : "guests"}`}
            />
            <Fact label="Total" value={formatMoney(Number(booking.amount))} />
            {Number(booking.overtime_amount) > 0 ? (
              <Fact
                label={`Overtime (${booking.overtime_minutes} minutes)`}
                value={formatMoney(Number(booking.overtime_amount))}
              />
            ) : null}
            <Fact
              label="Payment method"
              value={cash ? "Cash" : bankTransfer ? "Bank transfer" : "Online — Paystack"}
            />
            <Fact label="Payment status" value={paymentStatus} />
            <Fact
              label="Booking status"
              value={confirmed ? "Confirmed" : "Awaiting administrator confirmation"}
            />
            {payment?.paid_at ? <Fact label="Paid at" value={formatDate(payment.paid_at)} /> : null}
          </dl>
          <p className="text-brand-brown/45 mt-7 border-t pt-4 text-xs">
            {confirmed
              ? "Present this ticket and booking reference when arriving at The Penetralia Hub."
              : "Present this ticket when you arrive. Payment remains pending until an administrator verifies the uploaded receipt."}
          </p>
        </article>

        <article
          id="booking-invoice"
          className="border-brand-brown/15 mx-auto mt-6 max-w-3xl rounded-2xl border bg-white p-7 text-left shadow-sm print:mt-8 print:max-w-none print:break-before-page print:border-0 print:shadow-none"
        >
          <header className="border-brand-brown/10 flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[.18em] text-[#806300] uppercase">
                The Penetralia Hub
              </p>
              <h2 className="mt-2 text-2xl font-semibold">Booking Invoice</h2>
            </div>
            <div className="text-left text-xs sm:text-right">
              <p className="text-brand-brown/45 uppercase">Invoice reference</p>
              <p className="mt-1 font-semibold">{booking.booking_reference}</p>
            </div>
          </header>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <Fact label="Bill to" value={booking.customer_name} />
            <Fact label="Email" value={booking.customer_email} />
            <Fact label="Space" value={space.name} />
            <Fact label="Booking date" value={formatDate(booking.starts_at)} />
            <Fact
              label="Payment method"
              value={bankTransfer ? "Bank transfer" : cash ? "Cash" : "Online — Paystack"}
            />
            <Fact label="Payment status" value={paymentStatus} />
          </dl>
          <div className="border-brand-brown/10 mt-7 border-t pt-5">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-brand-brown/60">Space booking</span>
              <span className="font-semibold">{formatMoney(Number(booking.subtotal_amount))}</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 text-sm">
              <span className="text-brand-brown/60">
                VAT ({formatPercentage(Number(booking.tax_rate))})
              </span>
              <span className="font-semibold">{formatMoney(Number(booking.tax_amount))}</span>
            </div>
            {Number(booking.overtime_amount) > 0 ? (
              <div className="mt-3 flex items-center justify-between gap-4 text-sm">
                <span className="text-brand-brown/60">Overtime charge</span>
                <span className="font-semibold">
                  {formatMoney(Number(booking.overtime_amount))}
                </span>
              </div>
            ) : null}
            <div className="mt-3 flex items-center justify-between gap-4 text-lg font-semibold">
              <span>Total</span>
              <span>{formatMoney(Number(booking.amount) + Number(booking.overtime_amount))}</span>
            </div>
          </div>
          {!confirmed ? (
            <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              Payment receipt submitted. This invoice remains pending until payment is verified.
            </p>
          ) : null}
        </article>
        <BookingSlipActions reference={booking.booking_reference} />
        <Button asChild variant="link" className="mt-5 print:hidden">
          <Link href="/spaces">Browse more spaces</Link>
        </Button>
      </section>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </main>
  );
}
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-brand-brown/45 text-[10px] font-bold tracking-wide uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  );
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}
function formatMoney(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}
function formatPercentage(value: number) {
  return `${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value)}%`;
}
