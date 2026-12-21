"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Clock3, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AvailabilityDatePicker } from "@/components/booking/availability-date-picker";
import type { SpacePricingOption } from "@/types/space";
import { formatNaira, PRICING_PERIOD_LABELS } from "@/lib/pricing";

export function SpaceBookingCard({
  slug,
  name,
  pricingOptions,
  capacity,
  minimumHours,
  maximumHours,
}: {
  slug: string;
  name: string;
  pricingOptions: readonly SpacePricingOption[];
  capacity: number;
  minimumHours: number;
  maximumHours: number;
}) {
  if (!pricingOptions.length) {
    return <PricingUnavailableCard name={name} />;
  }

  return (
    <PricedSpaceBookingCard
      slug={slug}
      name={name}
      pricingOptions={pricingOptions}
      capacity={capacity}
      minimumHours={minimumHours}
      maximumHours={maximumHours}
    />
  );
}

function PricedSpaceBookingCard({
  slug,
  name,
  pricingOptions,
  capacity,
  minimumHours,
  maximumHours,
}: {
  slug: string;
  name: string;
  pricingOptions: readonly SpacePricingOption[];
  capacity: number;
  minimumHours: number;
  maximumHours: number;
}) {
  const [selectedPeriod, setSelectedPeriod] = useState(pricingOptions[0]?.period ?? "hourly");
  const selectedRate = pricingOptions.find((rate) => rate.period === selectedPeriod)!;
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const [partySize, setPartySize] = useState(1);
  const rateDuration = Math.ceil((selectedRate?.durationMinutes ?? 60) / 60);
  const minimumHourlyDuration = Math.max(1, Math.ceil(minimumHours));
  const maximumHourlyDuration = Math.max(minimumHourlyDuration, Math.floor(maximumHours));
  const [hourlyDuration, setHourlyDuration] = useState(minimumHourlyDuration);
  const requestedDuration = selectedPeriod === "hourly" ? hourlyDuration : rateDuration;
  const [effectiveDuration, setEffectiveDuration] = useState(requestedDuration);
  const [date, setDate] = useState("");
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const total =
    selectedPeriod === "hourly"
      ? (selectedRate?.amount ?? 0) * requestedDuration
      : (selectedRate?.amount ?? 0);
  const checkoutHref = useMemo(() => {
    const query = new URLSearchParams({
      time: selectedTime,
      duration: String(effectiveDuration),
      rate: selectedPeriod,
      guests: String(partySize),
    });
    if (date) query.set("date", date);
    return `/book/${slug}?${query.toString()}`;
  }, [date, effectiveDuration, partySize, selectedPeriod, selectedTime, slug]);
  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    fetch(
      `/api/spaces/${slug}/availability?date=${date}&duration=${requestedDuration}&period=${selectedPeriod}&guests=${partySize}`,
      {
        signal: controller.signal,
      },
    )
      .then((r) => r.json())
      .then((body) => {
        const times = Array.isArray(body.times) ? body.times : [];
        setAvailableTimes(times);
        setEffectiveDuration(
          Number.isFinite(body.durationMinutes) ? body.durationMinutes / 60 : requestedDuration,
        );
        setSelectedTime((current) => (times.includes(current) ? current : (times[0] ?? "")));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setAvailableTimes([]);
        }
      });
    return () => controller.abort();
  }, [date, partySize, requestedDuration, selectedPeriod, slug]);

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
            duration={requestedDuration}
            period={selectedPeriod}
            guests={partySize}
            value={date}
            onChange={setDate}
            className="mt-2"
          />
        </div>

        {selectedPeriod === "hourly" ? (
          <label className="block">
            <span className="booking-label">Number of hours</span>
            <span className="relative mt-2 block">
              <select
                value={hourlyDuration}
                onChange={(event) => setHourlyDuration(Number(event.target.value))}
                className="border-brand-brown/15 focus:border-brand-yellow focus:ring-brand-yellow/20 h-12 w-full appearance-none rounded-lg border bg-white px-4 text-sm transition outline-none focus:ring-2"
              >
                {Array.from(
                  { length: maximumHourlyDuration - minimumHourlyDuration + 1 },
                  (_, index) => minimumHourlyDuration + index,
                ).map((hours) => (
                  <option key={hours} value={hours}>
                    {hours} {hours === 1 ? "hour" : "hours"}
                  </option>
                ))}
              </select>
              <ChevronDown className="text-brand-brown/45 pointer-events-none absolute top-4 right-4 size-4" />
            </span>
          </label>
        ) : null}

        <label className="block">
          <span className="booking-label">Number of guests</span>
          <span className="relative mt-2 block">
            <Users className="text-brand-brown/45 pointer-events-none absolute top-4 left-4 size-4" />
            <select
              value={partySize}
              onChange={(event) => setPartySize(Number(event.target.value))}
              className="border-brand-brown/15 focus:border-brand-yellow focus:ring-brand-yellow/20 h-12 w-full appearance-none rounded-lg border bg-white pr-10 pl-11 text-sm transition outline-none focus:ring-2"
            >
              {Array.from({ length: capacity }, (_, index) => index + 1).map((guests) => (
                <option key={guests} value={guests}>
                  {guests} {guests === 1 ? "guest" : "guests"}
                </option>
              ))}
            </select>
            <ChevronDown className="text-brand-brown/45 pointer-events-none absolute top-4 right-4 size-4" />
          </span>
        </label>

        <label className="block">
          <span className="booking-label">Preferred arrival time</span>
          <span className="relative mt-2 block">
            <Clock3 className="text-brand-brown/45 pointer-events-none absolute top-4 left-4 size-4" />
            <select
              value={selectedTime}
              disabled={!date || availableTimes.length === 0}
              onChange={(event) => setSelectedTime(event.target.value)}
              className="border-brand-brown/15 focus:border-brand-yellow focus:ring-brand-yellow/20 h-12 w-full appearance-none rounded-lg border bg-white pr-10 pl-11 text-sm transition outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {!date ? <option value="">Select a date first</option> : null}
              {date && availableTimes.length === 0 ? (
                <option value="">No available arrival times</option>
              ) : null}
              {availableTimes.map((time) => (
                <option key={time} value={time}>
                  {formatTime(time)}
                </option>
              ))}
            </select>
            <ChevronDown className="text-brand-brown/45 pointer-events-none absolute top-4 right-4 size-4" />
          </span>
          {date && availableTimes.length === 0 ? (
            <p className="text-brand-brown/50 mt-2 text-xs">
              No times are available for this date and duration.
            </p>
          ) : null}
        </label>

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
        <SummaryRow label="Guests" value={String(partySize)} />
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
        <a href="mailto:bookings@penetraliahub.com?subject=Pricing enquiry">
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

function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(2000, 0, 1, hour, minute));
}
