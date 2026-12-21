"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

const availabilityDaySchema = z.object({
  enabled: z.boolean(),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/),
});

const spaceInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(120),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.string().trim().min(2).max(80),
    accessType: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(10).max(500),
    description: z.array(z.string().trim().min(1)).min(1).max(20),
    location: z.string().trim().min(2).max(160),
    capacity: z.number().int().positive(),
    amenities: z.array(z.string()).max(30),
    pricePerHour: z.number().nonnegative(),
    pricingOptions: z.array(
      z.object({
        id: z.enum([
          "hourly",
          "daily",
          "half_day",
          "full_day",
          "weekend",
          "weekly",
          "monthly",
          "annually",
        ]),
        label: z.string(),
        durationMinutes: z.number().int().positive(),
        amount: z.number().positive(),
      }),
    ),
    minimumHours: z.number().int().positive(),
    maximumHours: z.number().int().positive(),
    leadTimeHours: z.number().int().nonnegative(),
    bufferMinutes: z.number().int().nonnegative(),
    allowMultipleBookingsPerDay: z.boolean(),
    availability: z.record(z.string(), availabilityDaySchema),
    status: z.enum(["draft", "published", "inactive"]),
    featured: z.boolean(),
    images: z.array(z.string().url()).min(1).max(15),
    videos: z.array(z.string().url()).max(2),
  })
  .refine((value) => value.maximumHours >= value.minimumHours, {
    message: "Maximum duration must be at least the minimum duration.",
  });

export type SaveSpaceInput = z.input<typeof spaceInputSchema>;
export type SpaceActionState = { ok: boolean; message: string; slug?: string };

export async function saveSpace(input: SaveSpaceInput): Promise<SpaceActionState> {
  await requireAdmin();
  const parsed = spaceInputSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid space." };

  const value = parsed.data;
  const supabase = await createClient();
  const payload = {
    name: value.name,
    slug: value.slug,
    category: value.category,
    access_type: value.accessType,
    summary: value.summary,
    description: value.description,
    location: value.location,
    capacity: value.capacity,
    amenities: value.amenities,
    price_per_hour: value.pricePerHour,
    minimum_hours: value.minimumHours,
    maximum_hours: value.maximumHours,
    lead_time_hours: value.leadTimeHours,
    buffer_minutes: value.bufferMinutes,
    allow_multiple_bookings_per_day: value.allowMultipleBookingsPerDay,
    availability: value.availability,
    status: value.status,
    featured: value.featured,
  };

  const query = value.id
    ? supabase.from("spaces").update(payload).eq("id", value.id).select("id, slug").single()
    : supabase.from("spaces").insert(payload).select("id, slug").single();
  const { data: space, error: spaceError } = await query;
  if (spaceError) return { ok: false, message: spaceError.message };

  const { error: deleteError } = await supabase
    .from("space_media")
    .delete()
    .eq("space_id", space.id);
  if (deleteError) return { ok: false, message: deleteError.message };

  const media = [
    ...value.images.map((url, position) => ({
      space_id: space.id,
      media_type: "image",
      url,
      alt_text: `${value.name} image ${position + 1}`,
      position,
    })),
    ...value.videos.map((url, position) => ({
      space_id: space.id,
      media_type: "video",
      url,
      alt_text: `${value.name} video ${position + 1}`,
      position,
    })),
  ];
  const { error: mediaError } = await supabase.from("space_media").insert(media);
  if (mediaError) return { ok: false, message: mediaError.message };

  const pricingOptions = value.pricingOptions.map((option) => ({
    space_id: space.id,
    period: option.id,
    amount: option.amount,
    duration_minutes: option.durationMinutes,
  }));
  if (pricingOptions.length) {
    const { error: pricingError } = await supabase
      .from("space_pricing_options")
      .upsert(pricingOptions, {
        onConflict: "space_id,period",
      });
    if (pricingError) return { ok: false, message: pricingError.message };
  }

  let pricingDeleteQuery = supabase.from("space_pricing_options").delete().eq("space_id", space.id);
  if (pricingOptions.length) {
    const retainedPeriods = pricingOptions.map((option) => option.period).join(",");
    pricingDeleteQuery = pricingDeleteQuery.not("period", "in", `(${retainedPeriods})`);
  }
  const { error: pricingDeleteError } = await pricingDeleteQuery;
  if (pricingDeleteError) return { ok: false, message: pricingDeleteError.message };

  revalidateSpaceRoutes(space.slug);
  return { ok: true, message: "Space saved successfully.", slug: space.slug };
}

export async function setSpaceStatus(id: string, status: "published" | "inactive") {
  await requireAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, message: "Invalid space id." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spaces")
    .update({ status })
    .eq("id", parsedId.data)
    .select("slug")
    .single();
  if (error) return { ok: false, message: error.message };
  revalidateSpaceRoutes(data.slug);
  return { ok: true, message: `Space ${status === "published" ? "activated" : "deactivated"}.` };
}

export async function deleteSpace(id: string): Promise<SpaceActionState> {
  await requireAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, message: "Invalid space id." };

  const supabase = await createClient();
  const { data: space, error: readError } = await supabase
    .from("spaces")
    .select("slug, space_media(media_type, url)")
    .eq("id", parsedId.data)
    .single();
  if (readError) return { ok: false, message: readError.message };

  const { error: deleteError } = await supabase.from("spaces").delete().eq("id", parsedId.data);
  if (deleteError) return { ok: false, message: deleteError.message };

  const storagePaths = { "space-images": [] as string[], "space-videos": [] as string[] };
  for (const media of space.space_media ?? []) {
    const bucket = media.media_type === "video" ? "space-videos" : "space-images";
    const marker = `/storage/v1/object/public/${bucket}/`;
    const path = media.url.split(marker)[1];
    if (path) storagePaths[bucket].push(decodeURIComponent(path));
  }
  await Promise.all(
    Object.entries(storagePaths).map(([bucket, paths]) =>
      paths.length ? supabase.storage.from(bucket).remove(paths) : Promise.resolve(),
    ),
  );

  revalidateSpaceRoutes(space.slug);
  return { ok: true, message: "Space deleted." };
}

function revalidateSpaceRoutes(slug: string) {
  revalidatePath("/");
  revalidatePath("/spaces");
  revalidatePath(`/spaces/${slug}`);
  revalidatePath("/admin/spaces");
}
