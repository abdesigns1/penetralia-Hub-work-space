import { connection } from "next/server";
import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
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
      "booking_reference,customer_name,customer_email,starts_at,ends_at,duration_minutes,amount,currency,status,payment_method,spaces(name,location),payments(status,paid_at)",
    )
    .eq("booking_reference", decoded)
    .maybeSingle();
  if (!booking) notFound();
  const cash = booking.payment_method === "cash";
  const bankTransfer = booking.payment_method === "bank_transfer";
  const manualPayment = cash || bankTransfer;
  const confirmed = booking.status === "confirmed";
  const space = booking.spaces as unknown as { name: string; location: string };
  const payment = (booking.payments as Array<{ status: string; paid_at: string | null }>)[0];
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
          id="booking-slip"
          className="border-brand-brown/15 mx-auto mt-10 max-w-3xl rounded-2xl border bg-white p-7 text-left shadow-sm print:mt-0 print:max-w-none print:border-0 print:shadow-none"
        >
          <header className="border-brand-brown/10 border-b pb-5">
            <p className="text-xs font-bold tracking-[.18em] text-[#806300] uppercase">
              The Penetralia Hub
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Booking Slip</h2>
            <p className="text-brand-brown/55 mt-1 text-sm">
              Reference: <strong>{booking.booking_reference}</strong>
            </p>
          </header>
          {!confirmed ? (
            <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <strong className="block">Pending confirmation</strong>
              <span className="mt-1 block">
                This slip is not proof of payment. Bring this slip and your proof of payment so The
                Penetralia Hub team can verify and confirm your booking.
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
            <Fact label="Total" value={formatMoney(Number(booking.amount))} />
            <Fact
              label="Payment method"
              value={cash ? "Cash" : bankTransfer ? "Bank transfer" : "Online — Paystack"}
            />
            <Fact
              label="Payment status"
              value={payment?.status === "success" ? "Paid" : "Pending"}
            />
            <Fact
              label="Booking status"
              value={confirmed ? "Confirmed" : "Awaiting administrator confirmation"}
            />
            {payment?.paid_at ? <Fact label="Paid at" value={formatDate(payment.paid_at)} /> : null}
          </dl>
          <p className="text-brand-brown/45 mt-7 border-t pt-4 text-xs">
            {confirmed
              ? "Present this slip and booking reference when arriving at The Penetralia Hub."
              : "Bring this slip together with your proof of payment for verification and confirmation."}
          </p>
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
