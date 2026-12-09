import { connection } from "next/server";
import Link from "next/link";
import { Building2, Clock3, ReceiptText, ShieldCheck } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { CopyBankDetailsButton } from "@/components/booking/copy-bank-details-button";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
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
      .select("booking_reference,customer_name,amount,currency,status,payment_method,spaces(name)")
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
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <CopyBankDetailsButton
                  accountNumber={bank.accountNumber}
                  reference={booking.booking_reference}
                />
                <Button asChild className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]">
                  <Link href={`/booking/${encodeURIComponent(booking.booking_reference)}/success`}>
                    <ReceiptText /> View and print booking slip
                  </Link>
                </Button>
              </div>
            </div>
          </article>

          <p className="text-brand-brown/50 mt-5 text-center text-xs leading-5">
            Bring your booking slip and bank transfer receipt when you arrive so the team can
            confirm your payment.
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
