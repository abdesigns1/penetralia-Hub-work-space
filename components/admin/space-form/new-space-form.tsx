"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  Check,
  CheckCircle2,
  Clock3,
  ImagePlus,
  Italic,
  Link2,
  List,
  Plus,
  Play,
  Trash2,
  Upload,
  Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { saveSpace } from "@/app/admin/(protected)/spaces/actions";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { SpaceDetails } from "@/types/space";

import {
  ACCESS_TYPES,
  AMENITY_OPTIONS,
  INITIAL_SPACE_FORM_DATA,
  MAX_VIDEO_FILE_SIZE_BYTES,
  SPACE_CATEGORIES,
  SPACE_FORM_STEPS,
  PRICING_PERIODS,
  WEEKDAYS,
  slugifySpaceName,
  type NewSpaceFormData,
  type SpaceFormStepId,
} from "./space-form-config";
import { createFormDataFromSpace, getCompletedSteps, uploadMediaFiles } from "./space-form-utils";

const inputClassName =
  "border-brand-brown/25 bg-brand-cream/35 focus:border-brand-yellow focus:ring-brand-yellow/20 h-11 w-full rounded-md border px-4 text-sm outline-none transition placeholder:text-brand-brown/35 focus:ring-2";

export function NewSpaceForm({ initialSpace }: { initialSpace?: SpaceDetails }) {
  const [activeStep, setActiveStep] = useState<SpaceFormStepId>("basic");
  const [data, setData] = useState<NewSpaceFormData>(() =>
    initialSpace ? createFormDataFromSpace(initialSpace) : INITIAL_SPACE_FORM_DATA,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const localPreviewUrls = useRef(new Set<string>());
  const activeIndex = SPACE_FORM_STEPS.findIndex((step) => step.id === activeStep);

  const completedSteps = useMemo(() => getCompletedSteps(data), [data]);

  const completeCount = Object.values(completedSteps).filter(Boolean).length;

  useEffect(() => {
    const previewUrls = localPreviewUrls.current;
    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function createLocalPreview(file: File) {
    const url = URL.createObjectURL(file);
    localPreviewUrls.current.add(url);
    return url;
  }

  function update<K extends keyof NewSpaceFormData>(key: K, value: NewSpaceFormData[K]) {
    setData((current) => ({ ...current, [key]: value }));
    setMessage(null);
  }

  function changeStep(direction: -1 | 1) {
    const nextStep = SPACE_FORM_STEPS[activeIndex + direction];
    if (nextStep) {
      setActiveStep(nextStep.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function save(status: "draft" | "published") {
    if (status === "published" && completeCount < SPACE_FORM_STEPS.length) {
      const firstIncomplete = SPACE_FORM_STEPS.find((step) => !completedSteps[step.id]);
      if (firstIncomplete) setActiveStep(firstIncomplete.id);
      setMessage("Complete every section before publishing this space.");
      return;
    }

    setSaving(true);
    setMessage("Uploading media and saving space…");

    try {
      const supabase = createClient();
      const images = await uploadMediaFiles(
        supabase,
        "space-images",
        data.slug,
        data.images,
        data.imageFiles,
      );
      const videos = await uploadMediaFiles(
        supabase,
        "space-videos",
        data.slug,
        data.videoUrls,
        data.videoFiles,
      );
      const result = await saveSpace({
        id: initialSpace?.id,
        name: data.name,
        slug: data.slug,
        category: data.category,
        accessType: data.accessType,
        summary: data.summary,
        description: data.description
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean),
        location: data.location,
        capacity: Number(data.capacity),
        amenities: data.amenities,
        pricePerHour: Number(data.pricePerHour),
        pricingOptions: PRICING_PERIODS.flatMap((period) => {
          const amount = Number(data.pricingOptions[period.id]);
          return amount > 0 ? [{ ...period, amount }] : [];
        }),
        minimumHours: Number(data.minimumHours),
        maximumHours: Number(data.maximumHours),
        leadTimeHours: Number(data.leadTimeHours),
        bufferMinutes: Number(data.bufferMinutes),
        allowMultipleBookingsPerDay: data.allowMultipleBookingsPerDay,
        availability: data.availability,
        status,
        featured: data.featured,
        images,
        videos,
      });

      setMessage(result.message);
      if (result.ok && result.slug) {
        router.push(`/admin/spaces/${result.slug}`);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save this space.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1216px] px-5 py-9 sm:px-8 lg:px-10 lg:py-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            {initialSpace ? `Edit ${initialSpace.name}` : "Add New Space"}
          </h1>
          <p className="text-brand-brown/65 mt-1.5 text-sm">
            {initialSpace
              ? "Update public details, media, pricing, and booking rules for this space."
              : "Configure details, media, and pricing for your new workspace."}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="border-brand-brown/15 bg-white"
            onClick={() => save("draft")}
            disabled={saving}
          >
            {initialSpace ? "Save Changes" : "Save Draft"}
          </Button>
          <Button
            type="button"
            className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
            onClick={() => save("published")}
            disabled={saving}
          >
            {initialSpace ? "Update Space" : "Publish Space"}
          </Button>
        </div>
      </header>

      <section className="border-brand-brown/12 mt-8 rounded-lg border bg-white px-4 py-4 sm:px-5">
        <div className="admin-label flex items-center justify-between gap-4">
          <span>Setup Progress</span>
          <span className="text-[#806300]">{completeCount} of 7 sections complete</span>
        </div>
        <div className="bg-brand-brown/12 mt-3 h-1.5 overflow-hidden rounded-full">
          <div
            className="bg-brand-yellow h-full rounded-full transition-all duration-300"
            style={{ width: `${(completeCount / SPACE_FORM_STEPS.length) * 100}%` }}
          />
        </div>
      </section>

      {message ? (
        <p
          className="border-brand-yellow/40 bg-brand-yellow/10 text-brand-brown mt-4 rounded-md border px-4 py-3 text-sm"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        <StepNavigation
          activeStep={activeStep}
          completedSteps={completedSteps}
          onSelect={setActiveStep}
        />

        <form
          className="border-brand-brown/12 min-w-0 rounded-lg border bg-white p-5 sm:p-7"
          onSubmit={(event) => event.preventDefault()}
        >
          <StepHeader step={activeStep} />
          <div className="border-brand-brown/12 mt-4 border-t pt-6">
            {activeStep === "basic" && <BasicInfoStep data={data} update={update} />}
            {activeStep === "media" && (
              <MediaStep data={data} update={update} createLocalPreview={createLocalPreview} />
            )}
            {activeStep === "amenities" && <AmenitiesStep data={data} update={update} />}
            {activeStep === "pricing" && <PricingStep data={data} update={update} />}
            {activeStep === "rules" && <BookingRulesStep data={data} update={update} />}
            {activeStep === "availability" && <AvailabilityStep data={data} update={update} />}
            {activeStep === "visibility" && <VisibilityStep data={data} update={update} />}
          </div>

          <div className="border-brand-brown/10 mt-8 flex items-center justify-between border-t pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={activeIndex === 0}
              onClick={() => changeStep(-1)}
            >
              <ArrowLeft /> Previous
            </Button>
            {activeIndex < SPACE_FORM_STEPS.length - 1 ? (
              <Button
                type="button"
                className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
                onClick={() => changeStep(1)}
              >
                Next Step <ArrowRight />
              </Button>
            ) : (
              <Button
                type="button"
                className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
                onClick={() => save("published")}
                disabled={saving}
              >
                Publish Space <Check />
              </Button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}

function StepNavigation({
  activeStep,
  completedSteps,
  onSelect,
}: {
  activeStep: SpaceFormStepId;
  completedSteps: Record<SpaceFormStepId, boolean>;
  onSelect: (step: SpaceFormStepId) => void;
}) {
  return (
    <nav
      className="border-brand-brown/12 h-fit rounded-lg border bg-white p-2 lg:sticky lg:top-24"
      aria-label="Space setup sections"
    >
      <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
        {SPACE_FORM_STEPS.map((step, index) => {
          const active = step.id === activeStep;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left text-sm transition sm:px-4",
                  active
                    ? "bg-brand-yellow text-brand-black"
                    : "text-brand-brown/75 hover:bg-brand-cream",
                )}
              >
                <span>
                  <span className="mr-2 text-[10px] opacity-45 lg:hidden">0{index + 1}</span>
                  {step.label}
                </span>
                {completedSteps[step.id] ? (
                  <CheckCircle2 className="size-4 shrink-0 text-[#247351]" />
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const stepDescriptions: Record<SpaceFormStepId, { title: string; description: string }> = {
  basic: { title: "Basic Info", description: "Fundamental details to identify this space." },
  media: {
    title: "Media",
    description: "Add the three gallery images shown on the public detail page.",
  },
  amenities: {
    title: "Amenities",
    description: "Select everything guests receive with this space.",
  },
  pricing: {
    title: "Pricing",
    description: "Add any rates that are currently available, or leave this section blank.",
  },
  rules: {
    title: "Booking Rules",
    description: "Define booking duration, notice, and turnover time.",
  },
  availability: {
    title: "Availability",
    description: "Choose the days and hours guests can reserve.",
  },
  visibility: {
    title: "Visibility",
    description: "Control how this space appears on the public website.",
  },
};

function StepHeader({ step }: { step: SpaceFormStepId }) {
  const content = stepDescriptions[step];
  return (
    <header>
      <h2 className="text-xl font-semibold">{content.title}</h2>
      <p className="text-brand-brown/65 mt-1 text-sm">{content.description}</p>
    </header>
  );
}

type UpdateSpaceData = <K extends keyof NewSpaceFormData>(
  key: K,
  value: NewSpaceFormData[K],
) => void;

function BasicInfoStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  function handleName(value: string) {
    const wasGenerated = !data.slug || data.slug === slugifySpaceName(data.name);
    update("name", value);
    if (wasGenerated) update("slug", slugifySpaceName(value));
  }

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <FormField label="Space Name" htmlFor="space-name">
        <input
          id="space-name"
          className={inputClassName}
          value={data.name}
          onChange={(event) => handleName(event.target.value)}
          placeholder="e.g. Executive Boardroom Alpha"
          required
        />
      </FormField>
      <FormField label="URL Slug" htmlFor="space-slug">
        <div className="flex">
          <span className="border-brand-brown/15 bg-brand-cream text-brand-brown/55 flex h-11 items-center rounded-l-md border border-r-0 px-3 text-sm">
            /spaces/
          </span>
          <input
            id="space-slug"
            className={cn(inputClassName, "rounded-l-none")}
            value={data.slug}
            onChange={(event) => update("slug", slugifySpaceName(event.target.value))}
            placeholder="executive-boardroom-alpha"
          />
        </div>
      </FormField>
      <FormField label="Category" htmlFor="space-category">
        <select
          id="space-category"
          className={inputClassName}
          value={data.category}
          onChange={(event) => update("category", event.target.value)}
        >
          {SPACE_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Space Type" htmlFor="space-type">
        <select
          id="space-type"
          className={inputClassName}
          value={data.accessType}
          onChange={(event) => update("accessType", event.target.value)}
        >
          {ACCESS_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Location" htmlFor="space-location">
        <input
          id="space-location"
          className={inputClassName}
          value={data.location}
          onChange={(event) => update("location", event.target.value)}
        />
      </FormField>
      <FormField label="Maximum Guests" htmlFor="space-capacity">
        <input
          id="space-capacity"
          type="number"
          min="1"
          className={inputClassName}
          value={data.capacity}
          onChange={(event) => update("capacity", event.target.value)}
        />
      </FormField>
      <div className="md:col-span-2">
        <FormField label="Short Description" htmlFor="space-summary">
          <textarea
            id="space-summary"
            className={cn(inputClassName, "h-20 resize-none py-3")}
            value={data.summary}
            maxLength={220}
            onChange={(event) => update("summary", event.target.value)}
            placeholder="Brief summary of the space..."
          />
        </FormField>
      </div>
      <div className="md:col-span-2">
        <FormField label="About This Space" htmlFor="space-description">
          <div className="border-brand-brown/15 overflow-hidden rounded-md border">
            <div className="bg-brand-cream text-brand-brown/70 flex h-9 items-center gap-3 border-b px-4">
              <Bold className="size-4" />
              <Italic className="size-4" />
              <List className="size-4" />
              <Link2 className="size-4" />
            </div>
            <textarea
              id="space-description"
              className="placeholder:text-brand-brown/35 min-h-40 w-full resize-y bg-white px-4 py-4 text-sm leading-6 outline-none"
              value={data.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="Detailed description..."
            />
          </div>
        </FormField>
      </div>
    </div>
  );
}

function MediaStep({
  data,
  update,
  createLocalPreview,
}: {
  data: NewSpaceFormData;
  update: UpdateSpaceData;
  createLocalPreview: (file: File) => string;
}) {
  const [videoError, setVideoError] = useState<string | null>(null);
  const images = Array.from(
    { length: Math.max(3, data.images.length) },
    (_, index) => data.images[index] ?? "",
  );
  const imageFiles = Array.from(
    { length: images.length },
    (_, index) => data.imageFiles[index] ?? null,
  );

  function updateImageUrl(index: number, value: string) {
    const nextImages = [...images];
    const nextFiles = [...imageFiles];
    nextImages[index] = value;
    nextFiles[index] = null;
    update("images", nextImages);
    update("imageFiles", nextFiles);
  }

  function uploadImage(index: number, file?: File) {
    if (!file) return;
    const nextImages = [...images];
    const nextFiles = [...imageFiles];
    nextImages[index] = createLocalPreview(file);
    nextFiles[index] = file;
    update("images", nextImages);
    update("imageFiles", nextFiles);
  }

  function removeImage(index: number) {
    update(
      "images",
      images.filter((_, imageIndex) => imageIndex !== index),
    );
    update(
      "imageFiles",
      imageFiles.filter((_, imageIndex) => imageIndex !== index),
    );
  }

  const videos = Array.from(
    { length: Math.max(1, data.videoUrls.length) },
    (_, index) => data.videoUrls[index] ?? "",
  );
  const videoFiles = Array.from(
    { length: videos.length },
    (_, index) => data.videoFiles[index] ?? null,
  );

  function uploadVideo(index: number, file?: File) {
    if (!file) return;
    if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
      setVideoError(`${file.name} is larger than the 100 MB video upload limit.`);
      return;
    }
    setVideoError(null);
    const nextUrls = [...videos];
    const nextFiles = [...videoFiles];
    nextUrls[index] = createLocalPreview(file);
    nextFiles[index] = file;
    update("videoUrls", nextUrls);
    update("videoFiles", nextFiles);
  }

  function updateVideoUrl(index: number, value: string) {
    const nextUrls = [...videos];
    const nextFiles = [...videoFiles];
    nextUrls[index] = value;
    nextFiles[index] = null;
    update("videoUrls", nextUrls);
    update("videoFiles", nextFiles);
  }

  function removeVideo(index: number) {
    update(
      "videoUrls",
      videos.filter((_, videoIndex) => videoIndex !== index),
    );
    update(
      "videoFiles",
      videoFiles.filter((_, videoIndex) => videoIndex !== index),
    );
  }

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-3">
        {images.map((image, index) => (
          <div key={index} className="border-brand-brown/15 rounded-lg border p-3">
            <div className="bg-brand-cream text-brand-brown/45 relative grid aspect-[4/3] place-items-center overflow-hidden rounded-md">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="Space preview" className="h-full w-full object-cover" />
              ) : (
                <div className="text-center">
                  <ImagePlus className="mx-auto size-7" />
                  <p className="mt-2 text-xs">Gallery image {index + 1}</p>
                </div>
              )}
              {index === 0 ? (
                <span className="bg-brand-yellow text-brand-black absolute top-2 left-2 rounded px-2 py-1 text-[9px] font-bold tracking-wider uppercase">
                  Cover
                </span>
              ) : null}
            </div>
            <label
              htmlFor={`image-upload-${index}`}
              className="border-brand-brown/15 hover:bg-brand-cream mt-3 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border text-xs font-semibold transition"
            >
              <Upload className="size-3.5" /> Upload image
            </label>
            <input
              id={`image-upload-${index}`}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(event) => uploadImage(index, event.target.files?.[0])}
            />
            <div className="my-2 flex items-center gap-2">
              <span className="bg-brand-brown/10 h-px flex-1" />
              <span className="text-brand-brown/35 text-[9px] font-semibold tracking-wider uppercase">
                or use URL
              </span>
              <span className="bg-brand-brown/10 h-px flex-1" />
            </div>
            <label className="admin-label block" htmlFor={`image-${index}`}>
              Image URL
            </label>
            <input
              id={`image-${index}`}
              className={cn(inputClassName, "mt-2 h-10 px-3 text-xs")}
              value={imageFiles[index] ? "" : image}
              onChange={(event) => updateImageUrl(index, event.target.value)}
              placeholder="https://example.com/space-photo.jpg"
              disabled={Boolean(imageFiles[index])}
            />
            {imageFiles[index] ? (
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-brand-brown/50 min-w-0 truncate">
                  {imageFiles[index]?.name}
                </span>
                <button
                  type="button"
                  className="shrink-0 text-red-700 hover:underline"
                  onClick={() => updateImageUrl(index, "")}
                >
                  Clear
                </button>
              </div>
            ) : null}
            {images.length > 3 ? (
              <button
                type="button"
                className="text-brand-brown/45 mt-2 flex items-center gap-1 text-xs hover:text-red-700"
                onClick={() => removeImage(index)}
              >
                <Trash2 className="size-3" /> Remove
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        className="mt-4"
        disabled={images.length >= 15}
        onClick={() => {
          update("images", [...images, ""]);
          update("imageFiles", [...imageFiles, null]);
        }}
      >
        <Plus /> Add another image
      </Button>
      <p className="text-brand-brown/50 mt-4 text-xs leading-5">
        The first image becomes the large gallery cover. Images two and three form the stacked
        preview shown on the public space page. Maximum 15 images ({images.filter(Boolean).length}
        /15 added).
      </p>

      <div className="border-brand-brown/12 mt-8 border-t pt-7">
        <div className="mb-4 flex items-start gap-3">
          <span className="bg-brand-yellow/15 text-brand-brown grid size-10 shrink-0 place-items-center rounded-full">
            <Video className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Space Videos</h3>
            <p className="text-brand-brown/50 mt-1 text-xs leading-5">
              Add up to two optional walkthrough or promotional videos. Maximum 100 MB per video.
            </p>
          </div>
        </div>

        {videoError ? (
          <p
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {videoError}
          </p>
        ) : null}

        <div className="space-y-5">
          {videos.map((video, index) => (
            <div
              key={index}
              className="border-brand-brown/12 grid gap-5 rounded-lg border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"
            >
              <div>
                <p className="admin-label mb-2">Video {index + 1} Source</p>
                <label
                  htmlFor={`space-video-upload-${index}`}
                  className="border-brand-brown/20 hover:bg-brand-cream flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border text-sm font-semibold transition"
                >
                  <Upload className="size-4" /> Upload video
                </label>
                <input
                  id={`space-video-upload-${index}`}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="sr-only"
                  onChange={(event) => uploadVideo(index, event.target.files?.[0])}
                />
                <div className="my-3 flex items-center gap-3">
                  <span className="bg-brand-brown/10 h-px flex-1" />
                  <span className="text-brand-brown/35 text-[10px] font-semibold tracking-wider uppercase">
                    or use a URL
                  </span>
                  <span className="bg-brand-brown/10 h-px flex-1" />
                </div>
                <FormField label="Video URL" htmlFor={`space-video-${index}`}>
                  <input
                    id={`space-video-${index}`}
                    type="text"
                    className={inputClassName}
                    value={videoFiles[index] ? "" : video}
                    onChange={(event) => updateVideoUrl(index, event.target.value)}
                    placeholder="https://example.com/space-tour.mp4"
                    disabled={Boolean(videoFiles[index])}
                  />
                </FormField>
                <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                  <span className="text-brand-brown/55 min-w-0 truncate">
                    {videoFiles[index]?.name ?? "Direct MP4/WebM URL or public path"}
                  </span>
                  {(video || videos.length > 1) && (
                    <button
                      type="button"
                      className="shrink-0 text-red-700 hover:underline"
                      onClick={() => removeVideo(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <div className="bg-brand-cream border-brand-brown/12 relative grid aspect-video overflow-hidden rounded-lg border">
                {video ? (
                  <video
                    key={video}
                    className="h-full w-full bg-black object-cover"
                    src={video}
                    controls
                    preload="metadata"
                  >
                    Your browser does not support video playback.
                  </video>
                ) : (
                  <div className="text-brand-brown/45 grid place-items-center text-center">
                    <div>
                      <span className="border-brand-brown/15 mx-auto grid size-12 place-items-center rounded-full border bg-white">
                        <Play className="ml-0.5 size-5" />
                      </span>
                      <p className="mt-3 text-xs">Video {index + 1} preview</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {videos.length < 2 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                update("videoUrls", [...videos, ""]);
                update("videoFiles", [...videoFiles, null]);
              }}
            >
              <Plus /> Add second video
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AmenitiesStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  return (
    <fieldset>
      <legend className="sr-only">Included amenities</legend>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {AMENITY_OPTIONS.map((amenity) => {
          const selected = data.amenities.includes(amenity.id);
          return (
            <label
              key={amenity.id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-lg border p-4 transition",
                selected
                  ? "border-brand-yellow bg-brand-yellow/8"
                  : "border-brand-brown/12 hover:border-brand-brown/30",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected}
                onChange={() =>
                  update(
                    "amenities",
                    selected
                      ? data.amenities.filter((id) => id !== amenity.id)
                      : [...data.amenities, amenity.id],
                  )
                }
              />
              <span
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded border",
                  selected ? "border-brand-yellow bg-brand-yellow" : "border-brand-brown/25",
                )}
              >
                {selected ? <Check className="size-3.5" /> : null}
              </span>
              <span>
                <span className="block text-sm font-semibold">{amenity.label}</span>
                <span className="text-brand-brown/50 mt-1 block text-xs">
                  {amenity.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PricingStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {PRICING_PERIODS.map((period) => (
        <FormField
          key={period.id}
          label={`${period.label} Rate`}
          htmlFor={`rate-${period.id}`}
          hint="Leave blank when this option is not available."
        >
          <MoneyInput
            id={`rate-${period.id}`}
            value={data.pricingOptions[period.id]}
            onChange={(value) => {
              update("pricingOptions", { ...data.pricingOptions, [period.id]: value });
              if (period.id === "hourly") update("pricePerHour", value);
            }}
          />
        </FormField>
      ))}
      <div className="border-brand-yellow/35 bg-brand-yellow/8 rounded-lg border p-5 md:col-span-2">
        <p className="admin-label text-[#806300]">Optional public pricing</p>
        <p className="text-brand-brown/60 mt-2 text-sm">
          Guests will choose from every rate entered above. If every field is blank, the public
          website will show “Contact for pricing” and online booking will remain unavailable until a
          rate is added.
        </p>
      </div>
    </div>
  );
}

function BookingRulesStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <FormField label="Minimum Duration" htmlFor="rule-minimum">
        <UnitInput
          id="rule-minimum"
          value={data.minimumHours}
          unit="hours"
          onChange={(value) => update("minimumHours", value)}
        />
      </FormField>
      <FormField label="Maximum Duration" htmlFor="rule-maximum">
        <UnitInput
          id="rule-maximum"
          value={data.maximumHours}
          unit="hours"
          onChange={(value) => update("maximumHours", value)}
        />
      </FormField>
      <FormField
        label="Minimum Notice"
        htmlFor="lead-time"
        hint="How early a booking must be made."
      >
        <UnitInput
          id="lead-time"
          value={data.leadTimeHours}
          unit="hours"
          onChange={(value) => update("leadTimeHours", value)}
        />
      </FormField>
      <FormField
        label="Turnover Buffer"
        htmlFor="buffer-time"
        hint="Blocked time between bookings."
      >
        <UnitInput
          id="buffer-time"
          value={data.bufferMinutes}
          unit="minutes"
          onChange={(value) => update("bufferMinutes", value)}
        />
      </FormField>
      <div className="border-brand-yellow/35 bg-brand-yellow/8 rounded-lg border p-5 md:col-span-2">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={data.allowMultipleBookingsPerDay}
            onChange={(event) => update("allowMultipleBookingsPerDay", event.target.checked)}
            className="accent-brand-yellow mt-1 size-4"
          />
          <span>
            <span className="block text-sm font-semibold">Allow shared-capacity bookings</span>
            <span className="text-brand-brown/60 mt-1 block text-xs leading-5">
              Multiple customers can book overlapping times until their combined guest count fills
              this space&apos;s capacity. A date is crossed out only when no time can fit the
              requested guests. Turn this off when one booking should reserve the entire date.
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}

function AvailabilityStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  function updateDay(day: string, values: Partial<NewSpaceFormData["availability"][string]>) {
    update("availability", {
      ...data.availability,
      [day]: { ...data.availability[day], ...values },
    });
  }

  return (
    <div className="divide-brand-brown/10 border-brand-brown/12 divide-y rounded-lg border">
      {WEEKDAYS.map((day) => {
        const hours = data.availability[day];
        return (
          <div key={day} className="grid gap-3 px-4 py-4 sm:grid-cols-[150px_1fr] sm:items-center">
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={hours.enabled}
                onChange={(event) => updateDay(day, { enabled: event.target.checked })}
                className="accent-brand-yellow size-4"
              />
              {day}
            </label>
            {hours.enabled ? (
              <div className="flex items-center gap-2 sm:justify-end">
                <Clock3 className="text-brand-brown/35 size-4" />
                <input
                  type="time"
                  className={cn(inputClassName, "w-32")}
                  value={hours.opensAt}
                  onChange={(event) => updateDay(day, { opensAt: event.target.value })}
                />
                <span className="text-brand-brown/40 text-xs">to</span>
                <input
                  type="time"
                  className={cn(inputClassName, "w-32")}
                  value={hours.closesAt}
                  onChange={(event) => updateDay(day, { closesAt: event.target.value })}
                />
              </div>
            ) : (
              <span className="text-brand-brown/40 text-xs sm:text-right">Unavailable</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VisibilityStep({ data, update }: { data: NewSpaceFormData; update: UpdateSpaceData }) {
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="admin-label mb-3">Publication Status</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["draft", "published"] as const).map((status) => (
            <label
              key={status}
              className={cn(
                "cursor-pointer rounded-lg border p-4",
                data.status === status
                  ? "border-brand-yellow bg-brand-yellow/8"
                  : "border-brand-brown/12",
              )}
            >
              <input
                type="radio"
                name="status"
                value={status}
                checked={data.status === status}
                onChange={() => update("status", status)}
                className="accent-brand-yellow"
              />
              <span className="ml-3 text-sm font-semibold capitalize">{status}</span>
              <p className="text-brand-brown/50 mt-2 pl-7 text-xs leading-5">
                {status === "draft"
                  ? "Only administrators can access this space."
                  : "Guests can discover and book this space."}
              </p>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="border-brand-brown/12 flex cursor-pointer items-start gap-3 rounded-lg border p-4">
        <input
          type="checkbox"
          checked={data.featured}
          onChange={(event) => update("featured", event.target.checked)}
          className="accent-brand-yellow mt-1 size-4"
        />
        <span>
          <span className="block text-sm font-semibold">Feature this space</span>
          <span className="text-brand-brown/50 mt-1 block text-xs leading-5">
            Include it in the Featured Spaces section on the home page.
          </span>
        </span>
      </label>
    </div>
  );
}

function FormField({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="admin-label mb-2 block">
        {label}
      </label>
      {children}
      {hint ? <p className="text-brand-brown/45 mt-2 text-xs">{hint}</p> : null}
    </div>
  );
}

function MoneyInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex">
      <span className="border-brand-brown/15 bg-brand-cream text-brand-brown/60 flex h-11 items-center rounded-l-md border border-r-0 px-4 text-sm font-semibold">
        ₦
      </span>
      <input
        id={id}
        type="number"
        min="0"
        step="500"
        className={cn(inputClassName, "rounded-l-none")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function UnitInput({
  id,
  value,
  unit,
  onChange,
}: {
  id: string;
  value: string;
  unit: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex">
      <input
        id={id}
        type="number"
        min="0"
        className={cn(inputClassName, "rounded-r-none")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="border-brand-brown/15 bg-brand-cream text-brand-brown/50 flex h-11 items-center rounded-r-md border border-l-0 px-4 text-xs">
        {unit}
      </span>
    </div>
  );
}
