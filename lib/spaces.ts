import "server-only";

import { createClient } from "@/lib/supabase/server";
import { sortPricingOptions } from "@/lib/pricing";
import type {
  AmenityKey,
  PricingPeriod,
  SpaceAvailability,
  SpaceDetails,
  SpaceStatus,
} from "@/types/space";

interface SpaceRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  access_type: string;
  summary: string;
  description: string[];
  capacity: number;
  minimum_hours: number;
  maximum_hours: number;
  lead_time_hours: number;
  buffer_minutes: number;
  allow_multiple_bookings_per_day: boolean;
  price_per_hour: number | string;
  location: string;
  amenities: AmenityKey[];
  status: SpaceStatus;
  featured: boolean;
  availability: SpaceAvailability;
  space_media: Array<{
    media_type: "image" | "video";
    url: string;
    alt_text: string | null;
    position: number;
  }>;
  space_pricing_options: Array<{
    id: string;
    period: PricingPeriod;
    amount: number | string;
    duration_minutes: number;
  }>;
}

const spaceSelection = `
  id, slug, name, category, access_type, summary, description, capacity,
  minimum_hours, maximum_hours, lead_time_hours, buffer_minutes, allow_multiple_bookings_per_day,
  price_per_hour, location, amenities, status, featured, availability,
  space_media(media_type, url, alt_text, position),
  space_pricing_options(id, period, amount, duration_minutes)
`;

export async function getPublishedSpaces() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spaces")
    .select(spaceSelection)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Unable to load spaces: ${error.message}`);
  return (data as unknown as SpaceRow[]).map(mapSpaceRow);
}

export async function getPublishedSpace(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spaces")
    .select(spaceSelection)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error(`Unable to load space: ${error.message}`);
  return data ? mapSpaceRow(data as unknown as SpaceRow) : null;
}

export async function getAdminSpaces() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spaces")
    .select(spaceSelection)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Unable to load admin spaces: ${error.message}`);
  return (data as unknown as SpaceRow[]).map(mapSpaceRow);
}

export async function getAdminSpace(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spaces")
    .select(spaceSelection)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Unable to load admin space: ${error.message}`);
  return data ? mapSpaceRow(data as unknown as SpaceRow) : null;
}

function mapSpaceRow(row: SpaceRow): SpaceDetails {
  const media = [...(row.space_media ?? [])].sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    accessType: row.access_type,
    summary: row.summary,
    description: row.description,
    capacity: row.capacity,
    minimumHours: row.minimum_hours,
    maximumHours: row.maximum_hours,
    leadTimeHours: row.lead_time_hours,
    bufferMinutes: row.buffer_minutes,
    allowMultipleBookingsPerDay: row.allow_multiple_bookings_per_day,
    pricePerHour: Number(row.price_per_hour),
    pricingOptions: sortPricingOptions(
      (row.space_pricing_options ?? []).map((option) => ({
        id: option.id,
        period: option.period,
        amount: Number(option.amount),
        durationMinutes: option.duration_minutes,
      })),
    ),
    location: row.location,
    amenities: row.amenities,
    status: row.status,
    featured: row.featured,
    availability: row.availability,
    images: media
      .filter((item) => item.media_type === "image")
      .map((item) => ({ src: item.url, alt: item.alt_text ?? row.name })),
    videos: media
      .filter((item) => item.media_type === "video")
      .map((item) => ({ src: item.url, alt: item.alt_text ?? `${row.name} video` })),
  };
}
