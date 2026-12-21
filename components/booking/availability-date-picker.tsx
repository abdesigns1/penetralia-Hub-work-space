"use client";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { PricingPeriod } from "@/types/space";
export function AvailabilityDatePicker({
  slug,
  duration,
  period,
  guests,
  value,
  onChange,
  className,
}: {
  slug: string;
  duration: number;
  period: PricingPeriod;
  guests: number;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const [month, setMonth] = useState(() => (value ? fromDate(value) : new Date()));
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    Promise.resolve().then(() => setLoading(true));
    fetch(
      `/api/spaces/${slug}/availability?month=${monthKey}&duration=${duration}&period=${period}&guests=${guests}`,
      {
        signal: controller.signal,
      },
    )
      .then((r) => r.json())
      .then((body) =>
        setUnavailable(Array.isArray(body.unavailableDates) ? body.unavailableDates : []),
      )
      .catch((error) => {
        if (error.name !== "AbortError") setUnavailable([]);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [slug, duration, guests, monthKey, period]);
  const selected = value ? fromDate(value) : undefined;
  const unavailableDays = unavailable.map(fromDate);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={!slug}
          className={cn(
            "border-brand-brown/15 flex h-12 w-full items-center gap-3 rounded-lg border bg-white px-4 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <CalendarDays className="size-4 text-[#9b7900]" />
          <span className={value ? "" : "text-brand-brown/45"}>
            {value
              ? formatDate(selected!)
              : slug
                ? "Choose an available date"
                : "Select a space first"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <Calendar
          mode="single"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          onSelect={(day) => day && onChange(toDate(day))}
          disabled={[{ before: startToday() }, ...unavailableDays]}
          modifiers={{ unavailable: unavailableDays }}
          modifiersClassNames={{
            unavailable: "line-through decoration-red-600 decoration-2 opacity-45",
          }}
        />
        <p className="text-brand-brown/45 border-t px-3 pt-2 text-[11px]">
          {loading ? "Checking live availability…" : "Crossed-out dates have no available times."}
        </p>
      </PopoverContent>
    </Popover>
  );
}
function toDate(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}
function fromDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}
function startToday() {
  const value = new Date();
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}
function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}
