import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/booking/checkout-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPlatformSettings } from "@/lib/admin-settings";
import { getPublishedSpace } from "@/lib/spaces";

export const metadata: Metadata = {
  title: "Checkout — Penetralia Hub",
  description: "Complete your Penetralia Hub space booking and receive payment instructions.",
};

export default async function BookSpacePage({
  params,
  searchParams,
}: PageProps<"/book/[spaceId]">) {
  const [{ spaceId }, query] = await Promise.all([params, searchParams]);
  const [space, settings] = await Promise.all([getPublishedSpace(spaceId), getPlatformSettings()]);

  if (!space) notFound();

  const dateValue = Array.isArray(query.date) ? query.date[0] : query.date;
  const timeValue = Array.isArray(query.time) ? query.time[0] : query.time;
  const rateValue = Array.isArray(query.rate) ? query.rate[0] : query.rate;
  const selectedRate = space.pricingOptions.find((rate) => rate.period === rateValue);
  if (!selectedRate) notFound();
  const durationValue = Array.isArray(query.duration) ? query.duration[0] : query.duration;
  const guestsValue = Array.isArray(query.guests) ? query.guests[0] : query.guests;
  const requestedDuration = Number(durationValue);
  const requestedGuests = Number(guestsValue);
  const duration =
    Number.isFinite(requestedDuration) && requestedDuration > 0
      ? requestedDuration
      : selectedRate.durationMinutes / 60;
  const amount =
    selectedRate.period === "hourly" ? selectedRate.amount * duration : selectedRate.amount;
  const partySize =
    Number.isInteger(requestedGuests) && requestedGuests > 0 && requestedGuests <= space.capacity
      ? requestedGuests
      : 1;

  return (
    <main className="bg-brand-cream">
      <SiteHeader appearance="light" />
      <div className="section-shell py-12 sm:py-16 lg:py-24">
        <CheckoutForm
          space={space}
          taxRate={settings.tax_rate}
          selection={{
            date: dateValue ?? "",
            time: timeValue ?? "10:00",
            duration,
            partySize,
            pricingPeriod: selectedRate.period,
            amount,
          }}
        />
      </div>
      <SiteFooter />
    </main>
  );
}
