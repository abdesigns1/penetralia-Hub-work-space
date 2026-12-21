import { createClient } from "@/lib/supabase/client";
import type { SpaceDetails } from "@/types/space";

import {
  INITIAL_SPACE_FORM_DATA,
  MAX_VIDEO_FILE_SIZE_BYTES,
  type NewSpaceFormData,
  type SpaceFormStepId,
} from "./space-form-config";

export type StepCompletion = Record<SpaceFormStepId, boolean>;

export function createFormDataFromSpace(space: SpaceDetails): NewSpaceFormData {
  return {
    ...INITIAL_SPACE_FORM_DATA,
    name: space.name,
    slug: space.slug,
    category: space.category,
    accessType: space.accessType,
    summary: space.summary,
    description: space.description.join("\n\n"),
    location: space.location,
    capacity: String(space.capacity),
    images: space.images.map((image) => image.src),
    imageFiles: space.images.map(() => null),
    amenities: [...space.amenities],
    pricePerHour: space.pricePerHour > 0 ? String(space.pricePerHour) : "",
    pricingOptions: {
      ...INITIAL_SPACE_FORM_DATA.pricingOptions,
      ...Object.fromEntries(
        space.pricingOptions.map((option) => [option.period, String(option.amount)]),
      ),
    },
    minimumHours: String(space.minimumHours),
    videoUrls: space.videos.map((video) => video.src),
    videoFiles: space.videos.map(() => null),
    maximumHours: String(space.maximumHours),
    leadTimeHours: String(space.leadTimeHours),
    bufferMinutes: String(space.bufferMinutes),
    allowMultipleBookingsPerDay: space.allowMultipleBookingsPerDay,
    availability: space.availability,
    status: space.status === "inactive" ? "draft" : space.status,
    featured: space.featured,
  };
}

export function getCompletedSteps(data: NewSpaceFormData): StepCompletion {
  return {
    basic: Boolean(data.name && data.slug && data.summary && data.description),
    media: data.images.length >= 3 && data.images.every(Boolean),
    amenities: data.amenities.length > 0,
    pricing: true,
    rules: Number(data.minimumHours) > 0 && Number(data.maximumHours) >= Number(data.minimumHours),
    availability: Object.values(data.availability).some((day) => day.enabled),
    visibility: Boolean(data.status),
  };
}

export async function uploadMediaFiles(
  supabase: ReturnType<typeof createClient>,
  bucket: "space-images" | "space-videos",
  slug: string,
  urls: string[],
  files: Array<File | null>,
) {
  return Promise.all(
    urls.map(async (url, index) => {
      const file = files[index];
      if (!file) return url;
      if (bucket === "space-videos" && file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
        throw new Error(`${file.name} exceeds the 100 MB video upload limit.`);
      }

      const path = `${slug}/${crypto.randomUUID()}-${index}.${getFileExtension(file.name)}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });

      if (error) throw new Error(`Unable to upload ${file.name}: ${error.message}`);
      return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    }),
  );
}

function getFileExtension(fileName: string) {
  return (
    fileName
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "bin"
  );
}
