"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  Clock3,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PricingPeriod, SpaceDetails } from "@/types/space";

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  company: z.string().trim().optional(),
  purpose: z.string().trim().optional(),
  notes: z.string().trim().max(500, "Notes must be 500 characters or fewer").optional(),
  paymentMethod: z.enum(["bank_transfer", "cash"]),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

export function CheckoutForm({
  space,
  selection,
  taxRate,
}: {
  space: SpaceDetails;
  taxRate: number;
  selection: {
    date: string;
    time: string;
    duration: number;
    partySize: number;
    pricingPeriod: PricingPeriod;
    amount: number;
  };
}) {
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const subtotal = selection.amount;
  const taxAmount = roundMoney(subtotal * (taxRate / 100));
  const total = roundMoney(subtotal + taxAmount);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { paymentMethod: "bank_transfer" },
  });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });

  const submit = handleSubmit(async (values) => {
    setSubmissionError(null);
    const endpoint =
      paymentMethod === "cash" ? "/api/bookings/cash" : "/api/bookings/bank-transfer";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spaceSlug: space.slug,
        date: selection.date,
        time: selection.time,
        durationHours: selection.duration,
        partySize: selection.partySize,
        pricingPeriod: selection.pricingPeriod,
        ...values,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setSubmissionError(result.error ?? "Unable to create the booking. Please try again.");
      return;
    }
    const destination = paymentMethod === "cash" ? result.slipUrl : result.paymentUrl;
    if (!destination) {
      setSubmissionError("The booking was created but the next page was unavailable.");
      return;
    }
    window.location.assign(destination);
  });

  return (
    <form
      onSubmit={submit}
      className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] xl:gap-20"
    >
      <div>
        <Link
          href={`/spaces/${space.slug}`}
          className="text-brand-brown/55 hover:text-brand-black inline-flex items-center gap-2 text-xs font-semibold transition"
        >
          <ArrowLeft className="size-4" /> Back to space
        </Link>
        <p className="eyebrow text-brand-yellow mt-10">Complete your booking</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
          Your details
        </h1>
        <p className="text-brand-brown/55 mt-4 max-w-xl text-sm leading-6">
          No account is needed. We’ll use these details to create your reservation and send your
          confirmation.
        </p>

        <section className="border-brand-brown/10 mt-10 rounded-2xl border bg-white p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Full name" error={errors.fullName?.message} required>
              <Input autoComplete="name" placeholder="Your full name" {...register("fullName")} />
            </Field>
            <Field label="Email address" error={errors.email?.message} required>
              <Input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
              />
            </Field>
            <Field label="Phone number" error={errors.phone?.message} required>
              <Input
                type="tel"
                autoComplete="tel"
                placeholder="+234 800 000 0000"
                {...register("phone")}
              />
            </Field>
            <Field label="Company or organisation">
              <Input autoComplete="organization" placeholder="Optional" {...register("company")} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Purpose of booking">
                <Input placeholder="Meeting, recording, workshop..." {...register("purpose")} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Additional notes" error={errors.notes?.message}>
                <Textarea
                  className="min-h-28 resize-none"
                  placeholder="Anything our team should know before you arrive?"
                  {...register("notes")}
                />
              </Field>
            </div>
          </div>
        </section>

        <fieldset className="border-brand-brown/10 mt-6 rounded-2xl border bg-white p-6 sm:p-8">
          <legend className="px-2 text-lg font-semibold">Payment method</legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === "bank_transfer" ? "border-brand-yellow bg-brand-yellow/10" : "border-brand-brown/15"}`}
            >
              <input
                type="radio"
                value="bank_transfer"
                {...register("paymentMethod")}
                className="accent-brand-yellow mt-1"
              />
              <Building2 className="size-5 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Online payment — bank transfer</span>
                <span className="text-brand-brown/55 mt-1 block text-xs leading-5">
                  View the company account details and transfer the exact booking amount.
                </span>
              </span>
            </label>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === "cash" ? "border-brand-yellow bg-brand-yellow/10" : "border-brand-brown/15"}`}
            >
              <input
                type="radio"
                value="cash"
                {...register("paymentMethod")}
                className="accent-brand-yellow mt-1"
              />
              <Banknote className="size-5 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Cash payment</span>
                <span className="text-brand-brown/55 mt-1 block text-xs leading-5">
                  Your reservation stays pending until an administrator confirms receipt.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div className="bg-brand-yellow/10 text-brand-brown/65 mt-6 flex items-start gap-3 rounded-xl p-4 text-xs leading-5">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#9b7900]" />
          <p>
            Your information is used only to manage this booking. Bank transfers remain pending
            until an administrator verifies receipt.
          </p>
        </div>
      </div>

      <aside className="border-brand-brown/10 overflow-hidden rounded-[26px] border bg-white shadow-[0_16px_50px_rgba(43,33,24,.06)] lg:sticky lg:top-6">
        <div className="relative aspect-[16/9]">
          <Image
            src={space.images[0].src}
            alt={space.images[0].alt}
            fill
            sizes="400px"
            className="object-cover"
          />
        </div>
        <div className="p-6 sm:p-7">
          <p className="text-[10px] font-extrabold tracking-[.16em] text-[#9b7900] uppercase">
            {space.category}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">{space.name}</h2>
          <div className="border-brand-brown/10 text-brand-brown/65 mt-6 space-y-3 border-y py-5 text-sm">
            <BookingFact icon={CalendarDays} label={formatDate(selection.date)} />
            <BookingFact
              icon={Clock3}
              label={`${selection.time} · ${selection.duration} ${selection.duration === 1 ? "hour" : "hours"}`}
            />
            <BookingFact icon={MapPin} label={space.location} />
            <BookingFact
              icon={Users}
              label={`${selection.partySize} ${selection.partySize === 1 ? "guest" : "guests"}`}
            />
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <SummaryRow
              label={selection.pricingPeriod.replace("_", " ")}
              value={formatNaira(subtotal)}
            />
            <SummaryRow
              label={`VAT (${formatPercentage(taxRate)})`}
              value={formatNaira(taxAmount)}
            />
            <div className="bg-brand-brown/10 h-px" />
            <SummaryRow label="Total" value={formatNaira(total)} strong />
          </div>

          {submissionError ? (
            <div
              className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              role="alert"
            >
              {submissionError}
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-brand-yellow text-brand-black mt-6 h-12 w-full rounded-full text-[11px] font-extrabold tracking-[.15em] uppercase hover:bg-[#ddb000]"
          >
            {isSubmitting
              ? "Creating booking..."
              : paymentMethod === "cash"
                ? "Reserve and pay cash"
                : "Continue to bank details"}{" "}
            {paymentMethod === "cash" ? <Banknote /> : <Building2 />}
          </Button>
          <div className="text-brand-brown/45 mt-5 flex items-center justify-center gap-2 text-center text-[11px]">
            {paymentMethod === "cash"
              ? "Cash bookings require administrator confirmation"
              : "Bank transfers require administrator confirmation"}
          </div>
          <p className="text-brand-brown/40 mt-3 text-center text-[10px] leading-4">
            By continuing, you agree to our{" "}
            <Link href="/policies/cancellations" className="underline underline-offset-2">
              cancellation and refund policy
            </Link>
            .
          </p>
        </div>
      </aside>
    </form>
  );
}

function Field({
  label,
  error,
  required = false,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="booking-label">
        {label}
        {required ? " *" : ""}
      </Label>
      <div className="mt-2">{children}</div>
      {error ? <p className="text-destructive mt-1.5 text-xs">{error}</p> : null}
    </div>
  );
}

function BookingFact({ icon: Icon, label }: { icon: typeof CalendarDays; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="size-4 text-[#9b7900]" />
      <span>{label}</span>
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
      className={`flex items-center justify-between gap-4 ${strong ? "text-base font-bold" : "text-brand-brown/60"}`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function formatDate(value: string) {
  if (!value) return "Choose a date after checkout";
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(`${value}T12:00:00+01:00`));
}

function formatNaira(amount: number) {
  return `₦${new Intl.NumberFormat("en-NG").format(amount)}`;
}

function formatPercentage(value: number) {
  return `${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value)}%`;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
