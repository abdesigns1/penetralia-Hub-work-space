"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AvailabilityDatePicker } from "@/components/booking/availability-date-picker";
import type { SpacePricingOption } from "@/types/space";
import { formatNaira, PRICING_PERIOD_LABELS } from "@/lib/pricing";

export function SpaceBookingCard({
  slug,
  name,
  pricingOptions,
}: {
  slug: string;
  name: string;
  pricingOptions: readonly SpacePricingOption[];
}) {
  if (!pricingOptions.length) {
    return <PricingUnavailableCard name={name} />;
  }

  return <PricedSpaceBookingCard slug={slug} name={name} pricingOptions={pricingOptions} />;
}

function PricedSpaceBookingCard({
  slug,
  name,
  pricingOptions,
}: {
  slug: string;
  name: string;
  pricingOptions: readonly SpacePricingOption[];
}) {
  const [selectedPeriod, setSelectedPeriod] = useState(pricingOptions[0]?.period ?? "hourly");
  const selectedRate = pricingOptions.find((rate) => rate.period === selectedPeriod)!;
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const duration = Math.ceil((selectedRate?.durationMinutes ?? 60) / 60);
  const [effectiveDuration, setEffectiveDuration] = useState(duration);
  const [date, setDate] = useState("");
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [slots, setSlots] = useState<Array<{ time: string; available: boolean }>>([]);
  const total = selectedRate?.amount ?? 0;
  const checkoutHref = useMemo(() => {
    const query = new URLSearchParams({
      time: selectedTime,
      duration: String(effectiveDuration),
      rate: selectedPeriod,
    });
    if (date) query.set("date", date);
    return `/book/${slug}?${query.toString()}`;
  }, [date, effectiveDuration, selectedPeriod, selectedTime, slug]);
  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    fetch(
      `/api/spaces/${slug}/availability?date=${date}&duration=${duration}&period=${selectedPeriod}`,
      {
        signal: controller.signal,
      },
    )
      .then((r) => r.json())
      .then((body) => {
        const times = Array.isArray(body.times) ? body.times : [];
        const nextSlots = Array.isArray(body.slots) ? body.slots : [];
        setAvailableTimes(times);
        setSlots(nextSlots);
        setEffectiveDuration(
          Number.isFinite(body.durationMinutes) ? body.durationMinutes / 60 : duration,
        );
        setSelectedTime((current) => (times.includes(current) ? current : (times[0] ?? "")));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setAvailableTimes([]);
          setSlots([]);
        }
      });
    return () => controller.abort();
  }, [date, duration, selectedPeriod, slug]);

  return (
    <aside className="border-brand-brown/10 rounded-[26px] border bg-white p-6 shadow-[0_16px_50px_rgba(43,33,24,.06)] sm:p-8 lg:sticky lg:top-6">
      <p className="text-3xl font-semibold tracking-[-0.04em]">From {formatNaira(total)}</p>
      <p className="text-brand-brown/50 mt-1 text-sm">/ {PRICING_PERIOD_LABELS[selectedPeriod]}</p>

      <div className="bg-brand-brown/10 my-7 h-px" />

      <div className="space-y-5">
        <div>
          <span className="booking-label">Select date</span>
          <AvailabilityDatePicker
            slug={slug}
            duration={duration}
            period={selectedPeriod}
            value={date}
            onChange={setDate}
            className="mt-2"
          />
        </div>

        <fieldset>
          <legend className="booking-label">Available time</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {slots.map(({ time, available }) => (
              <button
                key={time}
                type="button"
                disabled={!available}
                onClick={() => setSelectedTime(time)}
                className={`h-10 rounded-full border text-xs font-semibold transition ${selectedTime === time ? "border-brand-yellow bg-brand-yellow text-brand-black" : available ? "border-brand-brown/15 hover:border-brand-yellow" : "border-red-200 bg-red-50 text-red-500 line-through opacity-60"}`}
                aria-pressed={selectedTime === time}
                aria-label={`${time}${available ? " available" : " unavailable"}`}
              >
                {time}
              </button>
            ))}
          </div>
          {date && availableTimes.length === 0 ? (
            <p className="text-brand-brown/50 mt-2 text-xs">
              No times are available for this date and duration.
            </p>
          ) : null}
        </fieldset>

        <label className="block">
          <span className="booking-label">Price option</span>
          <span className="relative mt-2 block">
            <select
              value={selectedPeriod}
              onChange={(event) => setSelectedPeriod(event.target.value as typeof selectedPeriod)}
              className="border-brand-brown/15 focus:border-brand-yellow focus:ring-brand-yellow/20 h-12 w-full appearance-none rounded-lg border bg-white px-4 text-sm transition outline-none focus:ring-2"
            >
              {pricingOptions.map((rate) => (
                <option key={rate.period} value={rate.period}>
                  {PRICING_PERIOD_LABELS[rate.period]} — {formatNaira(rate.amount)}
                </option>
              ))}
            </select>
            <ChevronDown className="text-brand-brown/45 pointer-events-none absolute top-4 right-4 size-4" />
          </span>
        </label>
      </div>

      <div className="mt-7 rounded-xl bg-[#f1efeb] p-4 text-sm">
        <SummaryRow label="Workspace" value={name.replace(" Workspace", "")} />
        <SummaryRow label="Rate" value={PRICING_PERIOD_LABELS[selectedPeriod]} />
        <div className="bg-brand-brown/10 my-3 h-px" />
        <SummaryRow label="Total" value={formatNaira(total)} strong />
      </div>

      {date && selectedTime ? (
        <Button
          asChild
          className="bg-brand-yellow text-brand-black mt-5 h-12 w-full rounded-full text-[11px] font-extrabold tracking-[.16em] uppercase hover:bg-[#ddb000]"
        >
          <Link href={checkoutHref}>
            Continue booking <ArrowRight />
          </Link>
        </Button>
      ) : (
        <Button
          disabled
          className="mt-5 h-12 w-full rounded-full text-[11px] font-extrabold tracking-[.16em] uppercase"
        >
          Select a date to continue
        </Button>
      )}
      <p className="text-brand-brown/45 mt-7 text-center text-[11px] leading-5">
        No account required
        <br />
        Payment confirmed by our team
      </p>
    </aside>
  );
}

function PricingUnavailableCard({ name }: { name: string }) {
  return (
    <aside className="border-brand-brown/10 rounded-[26px] border bg-white p-6 shadow-[0_16px_50px_rgba(43,33,24,.06)] sm:p-8 lg:sticky lg:top-6">
      <p className="booking-label text-[#806300]">Pricing unavailable</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Contact for pricing</h2>
      <p className="text-brand-brown/55 mt-4 text-sm leading-6">
        Pricing for {name} is being finalized. Contact our team for current rates and booking
        assistance.
      </p>
      <Button
        asChild
        className="bg-brand-yellow text-brand-black mt-7 h-12 w-full rounded-full text-[11px] font-extrabold tracking-[.16em] uppercase hover:bg-[#ddb000]"
      >
        <a href="mailto:penetraliahub01@gmail.com?subject=Pricing enquiry">
          Contact our team <ArrowRight />
        </a>
      </Button>
    </aside>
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
      className={`flex items-center justify-between gap-4 py-1 ${strong ? "font-bold" : "text-brand-brown/65"}`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
