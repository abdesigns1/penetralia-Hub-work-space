import type { AmenityKey, PricingPeriod } from "@/types/space";
import { PRICING_PERIODS } from "@/lib/pricing";

export { PRICING_PERIODS };

export const MAX_VIDEO_FILE_SIZE_BYTES = 100 * 1024 * 1024;

export const SPACE_FORM_STEPS = [
  { id: "basic", label: "Basic Info" },
  { id: "media", label: "Media" },
  { id: "amenities", label: "Amenities" },
  { id: "pricing", label: "Pricing" },
  { id: "rules", label: "Booking Rules" },
  { id: "availability", label: "Availability" },
  { id: "visibility", label: "Visibility" },
] as const;

export type SpaceFormStepId = (typeof SPACE_FORM_STEPS)[number]["id"];

export const SPACE_CATEGORIES = [
  "Private Workspace",
  "Workspace",
  "Meeting Room",
  "Podcast Studio",
  "Training & Event Space",
  "Event Space",
] as const;

export const ACCESS_TYPES = [
  "Private Space",
  "Shared Workspace",
  "Private Meeting Room",
  "Private Studio",
  "Private Event Space",
] as const;

export const AMENITY_OPTIONS: ReadonlyArray<{
  id: AmenityKey;
  label: string;
  description: string;
}> = [
  { id: "wifi", label: "High-Speed Wi-Fi", description: "Reliable internet access" },
  { id: "power", label: "Backup Power", description: "Uninterrupted power supply" },
  { id: "climate", label: "Climate Control", description: "Air conditioning included" },
  { id: "seating", label: "Ergonomic Seating", description: "Comfortable work seating" },
  { id: "outlets", label: "Ample Outlets", description: "Convenient charging points" },
  { id: "parking", label: "Secure Parking", description: "On-site guest parking" },
  { id: "whiteboard", label: "Glass Whiteboard", description: "Writing and ideation surface" },
  { id: "display", label: "4K Smart TV", description: "Presentation-ready display" },
  { id: "recording", label: "Recording Equipment", description: "Professional audio equipment" },
  { id: "coffee", label: "Coffee Service", description: "Refreshments for guests" },
];

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface NewSpaceFormData {
  name: string;
  slug: string;
  category: string;
  accessType: string;
  summary: string;
  description: string;
  location: string;
  capacity: string;
  images: string[];
  imageFiles: Array<File | null>;
  videoUrls: string[];
  videoFiles: Array<File | null>;
  amenities: AmenityKey[];
  pricePerHour: string;
  pricingOptions: Record<PricingPeriod, string>;
  minimumHours: string;
  maximumHours: string;
  leadTimeHours: string;
  bufferMinutes: string;
  allowMultipleBookingsPerDay: boolean;
  availability: Record<string, { enabled: boolean; opensAt: string; closesAt: string }>;
  status: "draft" | "published";
  featured: boolean;
}

export const INITIAL_SPACE_FORM_DATA: NewSpaceFormData = {
  name: "",
  slug: "",
  category: SPACE_CATEGORIES[0],
  accessType: ACCESS_TYPES[0],
  summary: "",
  description: "",
  location: "Penetralia Hub",
  capacity: "4",
  images: [],
  imageFiles: [],
  videoUrls: [],
  videoFiles: [],
  amenities: ["wifi", "power", "climate", "seating"],
  pricePerHour: "",
  pricingOptions: {
    hourly: "",
    daily: "",
    half_day: "",
    full_day: "",
    weekend: "",
    weekly: "",
    monthly: "",
    annually: "",
  },
  minimumHours: "1",
  maximumHours: "8",
  leadTimeHours: "2",
  bufferMinutes: "30",
  allowMultipleBookingsPerDay: true,
  availability: Object.fromEntries(
    WEEKDAYS.map((day, index) => [
      day,
      { enabled: index < 6, opensAt: "08:00", closesAt: "18:00" },
    ]),
  ),
  status: "draft",
  featured: false,
};

export function slugifySpaceName(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
