import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CreditCard, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | The Penetralia Hub",
  description: "Cancellation, rescheduling, no-show, and refund terms for space bookings.",
};

export default function CancellationPolicyPage() {
  return (
    <main className="bg-brand-cream min-h-dvh py-16 sm:py-24">
      <article className="mx-auto w-full max-w-3xl px-5 sm:px-8">
        <div data-reveal>
          <Link
            href="/"
            className="text-brand-brown/55 hover:text-brand-black inline-flex items-center gap-2 text-xs font-semibold"
          >
            <ArrowLeft className="size-4" /> Back to The Penetralia Hub
          </Link>
          <p className="eyebrow text-brand-yellow mt-12">Booking policy</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
            Cancellation & Refund Policy
          </h1>
          <p className="text-brand-brown/60 mt-5 text-sm leading-7">
            This policy explains how cancellations, rescheduling, no-shows, and refunds are handled
            for bookings made with The Penetralia Hub. It applies unless a written agreement for a
            specific booking states otherwise.
          </p>
        </div>

        <div className="mt-10 space-y-5">
          <PolicySection icon={CalendarClock} title="Customer cancellations" delay={0}>
            Cancellations received at least 24 hours before the scheduled start time are eligible
            for a full refund of the booking amount. Requests made less than 24 hours before the
            booking are reviewed individually and may be non-refundable where the space can no
            longer reasonably be rebooked.
          </PolicySection>
          <PolicySection icon={CalendarClock} title="Rescheduling" delay={1}>
            A booking may be rescheduled once, subject to availability, when the request is received
            at least 24 hours before its scheduled start. Requests within 24 hours are subject to
            review. Any price difference for the replacement date, duration, or space must be paid
            before the change is confirmed.
          </PolicySection>
          <PolicySection icon={CreditCard} title="Refund processing" delay={2}>
            Approved refunds are returned by bank transfer or through another payment method agreed
            with the customer. Processing times depend on the receiving bank. Banking charges that
            cannot be recovered may be excluded where permitted and clearly communicated before the
            refund is approved.
          </PolicySection>
          <PolicySection icon={CalendarClock} title="Late arrival and no-shows" delay={0}>
            Booking time begins at the confirmed start time. Late arrival does not extend the
            reservation. A customer who does not arrive and has not cancelled is treated as a
            no-show, and the booking is non-refundable.
          </PolicySection>
          <PolicySection icon={CreditCard} title="Cancellation by The Penetralia Hub" delay={1}>
            If we must cancel because a space is unavailable, unsafe, or affected by circumstances
            within our control, the customer may choose a full refund or move the booking to an
            available date or comparable space without a rescheduling charge.
          </PolicySection>
          <PolicySection icon={Mail} title="How to request a cancellation" delay={2}>
            <span className="block">
              Email:{" "}
              <a className="underline underline-offset-2" href="mailto:contactus@penetraliahub.com">
                contactus@penetraliahub.com
              </a>
            </span>
            <span className="mt-2 block">
              Phone:{" "}
              <a className="underline underline-offset-2" href="tel:+2347084000052">
                07084000052
              </a>
              {" / "}
              <a className="underline underline-offset-2" href="tel:+2347087000382">
                07087000382
              </a>
            </span>
            <span className="mt-2 block">
              Include the booking reference, customer name, and reason for the request. A
              cancellation or refund is not complete until confirmation is sent by The Penetralia
              Hub.
            </span>
          </PolicySection>
        </div>

        <div className="border-brand-yellow/40 bg-brand-yellow/10 text-brand-brown/65 mt-8 rounded-xl border p-5 text-xs leading-6">
          Last updated: 27 August 2026. We may update this policy for future bookings. The policy in
          effect when a booking is placed will govern that booking.
        </div>
      </article>
    </main>
  );
}

function PolicySection({
  icon: Icon,
  title,
  children,
  delay,
}: {
  icon: typeof CalendarClock;
  title: string;
  children: React.ReactNode;
  delay: number;
}) {
  return (
    <section
      data-reveal
      data-reveal-delay={delay}
      className="border-brand-brown/10 rounded-2xl border bg-white p-6"
    >
      <div className="flex items-center gap-3">
        <span className="bg-brand-yellow/15 grid size-10 place-items-center rounded-full text-[#806300]">
          <Icon className="size-5" />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <p className="text-brand-brown/65 mt-4 text-sm leading-7">{children}</p>
    </section>
  );
}
