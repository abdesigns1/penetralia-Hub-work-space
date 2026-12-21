"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, LoaderCircle, MapPin, Users } from "lucide-react";

import { AvailabilityDatePicker } from "@/components/booking/availability-date-picker";
import { Button } from "@/components/ui/button";
import type { PricingPeriod, SpaceSummary } from "@/types/space";

const durationOptions: ReadonlyArray<{ value: PricingPeriod; label: string }> = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "half_day", label: "Half Day" },
  { value: "full_day", label: "Full Day" },
  { value: "weekend", label: "Weekend" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "annually", label: "Annually" },
];

export function BookingSearch({ spaces }: { spaces: SpaceSummary[] }) {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [date, setDate] = useState("");
  const [pricingPeriod, setPricingPeriod] = useState<PricingPeriod>("hourly");
  const [hourlyHours, setHourlyHours] = useState(1);
  const [partySize, setPartySize] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const selectedSpace = spaces.find((space) => space.slug === slug);
  const selectedRate = selectedSpace?.pricingOptions.find((rate) => rate.period === pricingPeriod);
  const minimumHourlyDuration = Math.max(1, Math.ceil(selectedSpace?.minimumHours ?? 1));
  const maximumHourlyDuration = Math.max(
    minimumHourlyDuration,
    Math.floor(selectedSpace?.maximumHours ?? minimumHourlyDuration),
  );
  const duration =
    pricingPeriod === "hourly"
      ? hourlyHours
      : Math.ceil((selectedRate?.durationMinutes ?? 60) / 60);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!slug || !date) return setError("Select a space and an available date.");
    if (!selectedRate) return setError("This pricing option is not available for that space.");
    setIsChecking(true);

    try {
      const response = await fetch(
        `/api/spaces/${slug}/availability?date=${date}&duration=${duration}&period=${pricingPeriod}&guests=${partySize}`,
      );
      const body = await response.json();

      if (!response.ok || !body.times?.length) {
        setError("That date is no longer available. Please choose another.");
        setIsChecking(false);
        return;
      }

      router.push(
        `/book/${slug}?date=${date}&duration=${(body.durationMinutes ?? duration * 60) / 60}&rate=${pricingPeriod}&time=${body.times[0]}&guests=${partySize}`,
      );
    } catch {
      setError("We could not check availability. Check your connection and try again.");
      setIsChecking(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="text-brand-black grid rounded-[28px] bg-white p-2 shadow-[0_22px_65px_rgba(0,0,0,.26)] md:grid-cols-[1fr_1fr_1fr_.7fr_auto] md:rounded-full md:shadow-2xl"
    >
      <label className="border-brand-brown/10 flex min-h-[70px] items-center gap-3 border-b px-4 py-3 md:min-h-0 md:border-b-0 md:px-5">
        <MapPin className="text-brand-brown/50 size-4" />
        <span className="min-w-0 flex-1">
          <span className="text-brand-brown/45 block text-[9px] font-bold tracking-[.16em] uppercase">
            Where
          </span>
          <select
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setDate("");
              const space = spaces.find((item) => item.slug === e.target.value);
              const firstAvailable = durationOptions.find((option) =>
                space?.pricingOptions.some((rate) => rate.period === option.value),
              );
              setPricingPeriod(firstAvailable?.value ?? "hourly");
              setHourlyHours(Math.max(1, Math.ceil(space?.minimumHours ?? 1)));
              setPartySize(1);
            }}
            className="mt-0.5 w-full bg-transparent text-sm outline-none"
          >
            <option value="">Select a space</option>
            {spaces.map((space) => (
              <option key={space.id} value={space.slug} disabled={!space.pricingOptions.length}>
                {space.name}
                {space.pricingOptions.length ? "" : " — pricing unavailable"}
              </option>
            ))}
          </select>
        </span>
      </label>
      <div className="border-brand-brown/10 min-h-[70px] border-b px-2 py-2 md:min-h-0 md:border-b-0 md:border-l md:px-3 md:py-1">
        <span className="text-brand-brown/45 ml-3 block text-[9px] font-bold tracking-[.16em] uppercase md:ml-2">
          When
        </span>
        <AvailabilityDatePicker
          slug={slug}
          duration={duration}
          period={pricingPeriod}
          guests={partySize}
          value={date}
          onChange={setDate}
          className="h-10 border-0 px-3 md:h-9 md:px-2"
        />
      </div>
      <label className="flex min-h-[70px] items-center gap-3 px-4 py-3 md:min-h-0 md:border-l md:px-5">
        <Clock3 className="text-brand-brown/50 size-4" />
        <span className="flex-1">
          <span className="text-brand-brown/45 block text-[9px] font-bold tracking-[.16em] uppercase">
            Duration
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <select
              value={pricingPeriod}
              onChange={(e) => {
                setPricingPeriod(e.target.value as PricingPeriod);
                setDate("");
              }}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            >
              {durationOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  disabled={
                    Boolean(selectedSpace) &&
                    !selectedSpace?.pricingOptions.some((rate) => rate.period === option.value)
                  }
                >
                  {option.label}
                  {selectedSpace &&
                  !selectedSpace.pricingOptions.some((rate) => rate.period === option.value)
                    ? " — unavailable"
                    : ""}
                </option>
              ))}
            </select>
            {pricingPeriod === "hourly" && selectedRate ? (
              <select
                aria-label="Number of hours"
                value={hourlyHours}
                onChange={(event) => {
                  setHourlyHours(Number(event.target.value));
                  setDate("");
                }}
                className="border-brand-brown/15 rounded-md border bg-white px-1 py-1 text-xs outline-none"
              >
                {Array.from(
                  { length: maximumHourlyDuration - minimumHourlyDuration + 1 },
                  (_, index) => minimumHourlyDuration + index,
                ).map((hours) => (
                  <option key={hours} value={hours}>
                    {hours}h
                  </option>
                ))}
              </select>
            ) : null}
          </span>
        </span>
      </label>
      <label className="flex min-h-[70px] items-center gap-3 border-t px-4 py-3 md:min-h-0 md:border-t-0 md:border-l md:px-5">
        <Users className="text-brand-brown/50 size-4" />
        <span className="min-w-0 flex-1">
          <span className="text-brand-brown/45 block text-[9px] font-bold tracking-[.16em] uppercase">
            Guests
          </span>
          <select
            aria-label="Number of guests"
            value={partySize}
            disabled={!selectedSpace}
            onChange={(event) => {
              setPartySize(Number(event.target.value));
              setDate("");
            }}
            className="mt-0.5 w-full bg-transparent text-sm outline-none disabled:opacity-50"
          >
            {Array.from({ length: selectedSpace?.capacity ?? 1 }, (_, index) => index + 1).map(
              (guests) => (
                <option key={guests} value={guests}>
                  {guests}
                </option>
              ),
            )}
          </select>
        </span>
      </label>
      <Button
        type="submit"
        disabled={isChecking}
        aria-busy={isChecking}
        className="bg-brand-black hover:bg-brand-brown mt-1 h-13 rounded-full px-7 text-xs tracking-wider uppercase md:mt-0 md:h-12"
      >
        {isChecking ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Checking…
          </>
        ) : (
          "Check availability"
        )}
      </Button>
      {error ? (
        <p className="mt-1 rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700 md:col-span-5 md:mx-4 md:mb-2">
          {error}
        </p>
      ) : null}
    </form>
  );
}
