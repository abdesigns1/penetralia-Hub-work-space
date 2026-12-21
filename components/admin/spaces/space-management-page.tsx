import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Eye, MapPin, Pencil, UsersRound } from "lucide-react";

import type { SpaceDetails } from "@/types/space";
import { formatNaira, getPrimaryPricingOption, PRICING_PERIOD_LABELS } from "@/lib/pricing";

import { DeleteSpaceButton } from "./delete-space-button";
import { Button } from "@/components/ui/button";

export function SpaceManagementPage({ space }: { space: SpaceDetails }) {
  const primaryPricing = getPrimaryPricingOption(space.pricingOptions);

  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 py-8 sm:px-8">
      <Link
        href="/admin/spaces"
        className="text-brand-brown/55 hover:text-brand-black inline-flex items-center gap-2 text-xs font-semibold"
      >
        <ArrowLeft className="size-4" /> Back to spaces
      </Link>
      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-[-0.04em]">{space.name}</h1>
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
              {space.status}
            </span>
          </div>
          <p className="text-brand-brown/55 mt-2 text-sm">
            Manage public content, availability, and pricing for this space.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline" className="bg-white">
            <Link href={`/spaces/${space.slug}`} target="_blank">
              <Eye /> View Public Page
            </Link>
          </Button>
          <Button asChild className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]">
            <Link href={`/admin/spaces/${space.slug}/edit`}>
              <Pencil /> Edit Space
            </Link>
          </Button>
        </div>
      </header>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <section className="border-brand-brown/10 overflow-hidden rounded-2xl border bg-white">
          <div className="relative aspect-[16/8]">
            <Image
              src={space.images[0].src}
              alt={space.images[0].alt}
              fill
              sizes="800px"
              className="object-cover"
            />
          </div>
          <div className="p-6">
            <p className="text-[10px] font-bold tracking-wider text-[#806300] uppercase">
              {space.category}
            </p>
            <p className="text-brand-brown/70 mt-3 text-sm leading-6">{space.summary}</p>
            <div className="border-brand-brown/10 mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <Fact icon={UsersRound} label="Capacity" value={`${space.capacity} guests`} />
              <Fact icon={CalendarClock} label="Minimum" value={`${space.minimumHours} hour`} />
              <Fact
                icon={CalendarClock}
                label="Booking mode"
                value={space.allowMultipleBookingsPerDay ? "Shared capacity" : "Entire day"}
              />
              <Fact icon={MapPin} label="Location" value={space.location} />
            </div>
          </div>
        </section>
        <aside className="space-y-5">
          <section className="border-brand-brown/10 rounded-2xl border bg-white p-5">
            <p className="admin-label">Pricing</p>
            <p className="mt-4 text-3xl font-semibold">
              {primaryPricing ? formatNaira(primaryPricing.amount) : "Not set"}
            </p>
            <p className="text-brand-brown/50 mt-1 text-xs">
              {primaryPricing
                ? `per ${PRICING_PERIOD_LABELS[primaryPricing.period]}`
                : "Add pricing when available"}
            </p>
          </section>
          <section className="border-brand-brown/10 rounded-2xl border bg-white p-5">
            <p className="admin-label">Gallery</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {space.images.map((image) => (
                <div key={image.src} className="relative aspect-square overflow-hidden rounded-md">
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="100px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
          <Button asChild variant="outline" className="w-full bg-white">
            <Link href="/admin/availability">
              <CalendarClock /> Manage Availability
            </Link>
          </Button>
          <DeleteSpaceButton id={space.id} name={space.name} />
        </aside>
      </div>
    </main>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UsersRound;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 text-[#806300]" />
      <div>
        <p className="text-brand-brown/45 text-[10px] font-semibold tracking-wide uppercase">
          {label}
        </p>
        <p className="mt-1 text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
