import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/booking/checkout-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublishedSpace } from "@/lib/spaces";

export const metadata: Metadata = {
  title: "Checkout — Penetralia Hub",
  description: "Complete your Penetralia Hub space booking securely with Paystack.",
};

export default async function BookSpacePage({
  params,
  searchParams,
}: PageProps<"/book/[spaceId]">) {
  const [{ spaceId }, query] = await Promise.all([params, searchParams]);
  const space = await getPublishedSpace(spaceId);

  if (!space) notFound();

  const durationValue = Array.isArray(query.duration) ? query.duration[0] : query.duration;
  const duration = Math.min(
    8,
    Math.max(space.minimumHours, Number(durationValue) || space.minimumHours),
  );
  const dateValue = Array.isArray(query.date) ? query.date[0] : query.date;
  const timeValue = Array.isArray(query.time) ? query.time[0] : query.time;
  const rateValue = Array.isArray(query.rate) ? query.rate[0] : query.rate;
  const selectedRate = space.pricingOptions.find((rate) => rate.period === rateValue);
  if (!selectedRate) notFound();

  return (
    <main className="bg-brand-cream">
      <SiteHeader appearance="light" />
      <div className="section-shell py-12 sm:py-16 lg:py-24">
        <CheckoutForm
          space={space}
          selection={{
            date: dateValue ?? "",
            time: timeValue ?? "10:00",
            duration,
            pricingPeriod: selectedRate.period,
            amount: selectedRate.amount,
          }}
        />
      </div>
      <SiteFooter />
    </main>
  );
}
