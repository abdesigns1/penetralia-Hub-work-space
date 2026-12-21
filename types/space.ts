export interface SpaceSummary {
  id: string;
  name: string;
  slug: string;
  capacity: number;
  minimumHours: number;
  maximumHours: number;
  pricingOptions: readonly SpacePricingOption[];
}

export type AmenityKey =
  | "wifi"
  | "power"
  | "climate"
  | "seating"
  | "outlets"
  | "parking"
  | "whiteboard"
  | "display"
  | "recording"
  | "coffee";

export type SpaceStatus = "draft" | "published" | "inactive";

export type PricingPeriod =
  "hourly" | "daily" | "half_day" | "full_day" | "weekend" | "weekly" | "monthly" | "annually";

export interface SpacePricingOption {
  id?: string;
  period: PricingPeriod;
  amount: number;
  durationMinutes: number;
}

export interface SpaceAvailabilityDay {
  enabled: boolean;
  opensAt: string;
  closesAt: string;
}

export type SpaceAvailability = Record<string, SpaceAvailabilityDay>;

export interface SpaceDetails {
  id: string;
  slug: string;
  name: string;
  category: string;
  accessType: string;
  summary: string;
  description: readonly string[];
  capacity: number;
  minimumHours: number;
  maximumHours: number;
  leadTimeHours: number;
  bufferMinutes: number;
  allowMultipleBookingsPerDay: boolean;
  pricePerHour: number;
  pricingOptions: readonly SpacePricingOption[];
  location: string;
  amenities: readonly AmenityKey[];
  status: SpaceStatus;
  featured: boolean;
  availability: SpaceAvailability;
  images: readonly { src: string; alt: string }[];
  videos: readonly { src: string; alt: string }[];
}
