import type { PricingPeriod, SpacePricingOption } from "@/types/space";

export const PRICING_PERIODS: ReadonlyArray<{
  id: PricingPeriod;
  label: string;
  durationMinutes: number;
}> = [
  { id: "hourly", label: "Hourly", durationMinutes: 60 },
  { id: "daily", label: "Daily", durationMinutes: 1440 },
  { id: "half_day", label: "Half Day", durationMinutes: 240 },
  { id: "full_day", label: "Full Day", durationMinutes: 480 },
  { id: "weekend", label: "Weekend", durationMinutes: 2880 },
  { id: "weekly", label: "Weekly", durationMinutes: 10080 },
  { id: "monthly", label: "Monthly", durationMinutes: 43200 },
  { id: "annually", label: "Annually", durationMinutes: 525600 },
];

export const PRICING_PERIOD_LABELS = Object.fromEntries(
  PRICING_PERIODS.map(({ id, label }) => [id, label]),
) as Record<PricingPeriod, string>;

const pricingPeriodOrder = new Map(PRICING_PERIODS.map(({ id }, index) => [id, index] as const));

export function sortPricingOptions<T extends Pick<SpacePricingOption, "period">>(
  options: readonly T[],
) {
  return [...options].sort(
    (left, right) =>
      (pricingPeriodOrder.get(left.period) ?? Number.MAX_SAFE_INTEGER) -
      (pricingPeriodOrder.get(right.period) ?? Number.MAX_SAFE_INTEGER),
  );
}

export function getPrimaryPricingOption(options: readonly SpacePricingOption[]) {
  return sortPricingOptions(options)[0];
}

export function formatPricingOption(
  option: SpacePricingOption | undefined,
  fallback = "Contact for pricing",
) {
  if (!option) return fallback;
  return `${formatNaira(option.amount)}/${PRICING_PERIOD_LABELS[option.period]}`;
}

export function formatNaira(amount: number) {
  return `₦${new Intl.NumberFormat("en-NG").format(amount)}`;
}
