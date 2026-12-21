import { connection } from "next/server";
import { Building2, Clock3, ShieldCheck } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { CopyBankDetailsButton } from "@/components/booking/copy-bank-details-button";
import { PaymentReceiptUpload } from "@/components/booking/payment-receipt-upload";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { bankTransferIsConfigured, getBankTransferDetails } from "@/lib/bank-transfer";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function BankTransferPaymentPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  await connection();
  const { reference } = await params;
  const decoded = decodeURIComponent(reference);
  const [{ data: booking }, bank] = await Promise.all([
    createAdminClient()
      .from("bookings")
      .select(
        "booking_reference,customer_name,subtotal_amount,tax_rate,tax_amount,amount,currency,status,payment_method,spaces(name),payments(receipt_uploaded_at)",
      )
      .eq("booking_reference", decoded)
      .maybeSingle(),
    getBankTransferDetails(),
  ]);

  if (!booking || booking.payment_method !== "bank_transfer" || !bankTransferIsConfigured(bank))
    notFound();

  if (["confirmed", "completed"].includes(booking.status)) {
    redirect(`/booking/${encodeURIComponent(booking.booking_reference)}/success`);
  }
  if (booking.status !== "pending_confirmation") notFound();

  const space = booking.spaces as unknown as { name: string };
  const payment = (
    booking.payments as unknown as Array<{ receipt_uploaded_at: string | null }> | null
  )?.[0];

  return (
    <main className="bg-brand-cream min-h-screen">
      <SiteHeader appearance="light" />
      <section className="section-shell py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <div className="bg-brand-yellow/20 mx-auto grid size-14 place-items-center rounded-full">
              <Building2 className="size-7 text-[#806300]" />
            </div>
            <p className="eyebrow text-brand-yellow mt-6">Complete your payment</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
              Transfer to our bank account
            </h1>
            <p className="text-brand-brown/60 mx-auto mt-4 max-w-xl leading-7">
              Your booking for {space.name} has been reserved and is pending confirmation. Transfer
              the exact amount below, then keep your receipt as proof of payment.
            </p>
          </div>

          <article className="border-brand-brown/10 mt-10 overflow-hidden rounded-2xl border bg-white shadow-sm">
            <header className="border-brand-brown/10 bg-brand-yellow/10 flex items-start gap-3 border-b p-5 sm:p-6">
              <Clock3 className="mt-0.5 size-5 shrink-0 text-[#806300]" />
              <div>
                <h2 className="font-semibold">Payment pending confirmation</h2>
                <p className="text-brand-brown/55 mt-1 text-sm">
                  The booking becomes confirmed only after an administrator verifies the transfer.
                </p>
              </div>
            </header>

            <dl className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
              <PaymentFact label="Bank" value={bank.bankName} />
              <PaymentFact label="Account name" value={bank.accountName} />
              <PaymentFact label="Account number" value={bank.accountNumber} emphasis />
              <PaymentFact
                label="Space booking"
                value={formatMoney(Number(booking.subtotal_amount), booking.currency)}
              />
              <PaymentFact
                label={`VAT (${formatPercentage(Number(booking.tax_rate))})`}
                value={formatMoney(Number(booking.tax_amount), booking.currency)}
              />
              <PaymentFact
                label="Amount to transfer"
                value={formatMoney(Number(booking.amount), booking.currency)}
                emphasis
              />
              <div className="sm:col-span-2">
                <PaymentFact
                  label="Transfer narration"
                  value={booking.booking_reference}
                  emphasis
                />
              </div>
            </dl>

            <div className="border-brand-brown/10 bg-brand-cream/60 border-t p-6 sm:p-8">
              <div className="flex items-start gap-3 text-sm leading-6">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#806300]" />
                <p>{bank.instructions}</p>
              </div>
              <div className="mt-6">
                <CopyBankDetailsButton
                  accountNumber={bank.accountNumber}
                  reference={booking.booking_reference}
                />
              </div>
            </div>
          </article>

          <div className="mt-6">
            <PaymentReceiptUpload
              reference={booking.booking_reference}
              uploadedAt={payment?.receipt_uploaded_at ?? undefined}
            />
          </div>

          <p className="text-brand-brown/50 mt-5 text-center text-xs leading-5">
            The receipt is stored privately and is visible only to authorized administrators.
          </p>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

function PaymentFact({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div>
      <dt className="text-brand-brown/45 text-[10px] font-bold tracking-[.14em] uppercase">
        {label}
      </dt>
      <dd className={`mt-2 ${emphasis ? "text-xl font-semibold" : "text-sm font-semibold"}`}>
        {value}
      </dd>
    </div>
  );
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercentage(value: number) {
  return `${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value)}%`;
}
