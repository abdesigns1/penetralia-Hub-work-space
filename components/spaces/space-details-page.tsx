import {
  Armchair,
  Building2,
  Car,
  Coffee,
  Clock3,
  LampDesk,
  MapPin,
  Monitor,
  Mic2,
  PlugZap,
  Snowflake,
  Users,
  Wifi,
  Zap,
} from "lucide-react";

import { SpaceBookingCard } from "@/components/booking/space-booking-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import type { AmenityKey, SpaceDetails } from "@/types/space";
import { SpaceGallery } from "@/components/spaces/space-gallery";
import { SpaceVideoGallery } from "@/components/spaces/space-video-gallery";

const amenityCatalog: Record<AmenityKey, { icon: typeof Wifi; label: string }> = {
  wifi: { icon: Wifi, label: "High-Speed Wi-Fi" },
  power: { icon: Zap, label: "Backup Power" },
  climate: { icon: Snowflake, label: "Climate Control" },
  seating: { icon: Armchair, label: "Ergonomic Seating" },
  outlets: { icon: PlugZap, label: "Ample Outlets" },
  parking: { icon: Car, label: "Secure Parking" },
  whiteboard: { icon: LampDesk, label: "Glass Whiteboard" },
  display: { icon: Monitor, label: "4K Smart TV" },
  recording: { icon: Mic2, label: "Recording Equipment" },
  coffee: { icon: Coffee, label: "Coffee & Refreshments" },
};

export function SpaceDetailsPage({ space }: { space: SpaceDetails }) {
  return (
    <main className="bg-brand-cream">
      <SiteHeader appearance="light" />
      <div className="mx-auto w-full max-w-[1440px] px-5 pt-8 sm:px-8 sm:pt-12 lg:px-5">
        <header data-reveal className="mb-8 max-w-5xl sm:mb-10 lg:mb-12">
          <div className="bg-brand-brown/[.045] text-brand-brown/75 inline-flex rounded-full px-3 py-1.5 text-[10px] font-extrabold tracking-[.16em] uppercase">
            {space.category}
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            {space.name}
          </h1>
          <p className="text-brand-brown/60 mt-5 max-w-4xl text-base leading-7 sm:text-lg sm:leading-8">
            {space.summary}
          </p>
        </header>

        <div data-reveal="scale">
          <SpaceGallery images={space.images} spaceName={space.name} />
        </div>
        {space.videos.length ? (
          <div data-reveal>
            <SpaceVideoGallery videos={space.videos} spaceName={space.name} />
          </div>
        ) : null}
      </div>

      <div className="section-shell pb-24 lg:pb-32">
        <div className="mt-16 grid items-start gap-12 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-20">
          <div data-reveal="left">
            <div className="border-brand-brown/10 grid gap-4 border-y py-6 text-sm sm:grid-cols-2 xl:grid-cols-4">
              <Fact icon={Users} label={`Up to ${space.capacity} Guests`} />
              <Fact icon={Building2} label={space.accessType} />
              <Fact icon={Clock3} label={`${space.minimumHours} Hour Min`} />
              <Fact icon={MapPin} label={space.location} />
            </div>

            <section className="mt-9">
              <h2 className="text-2xl font-semibold tracking-tight">About This Space</h2>
              <div className="text-brand-brown/65 mt-7 max-w-3xl space-y-5 text-sm leading-6">
                {space.description.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>

            <section className="mt-12">
              <p className="booking-label border-brand-brown/10 border-b pb-4">
                What&apos;s included
              </p>
              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
                {space.amenities.map((amenity) => {
                  const { icon: Icon, label } = amenityCatalog[amenity];
                  return (
                    <div key={amenity}>
                      <Icon className="size-5" strokeWidth={1.8} />
                      <p className="text-brand-brown/70 mt-3 text-xs">{label}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div data-reveal="right" className="lg:sticky lg:top-6">
            <SpaceBookingCard
              slug={space.slug}
              name={space.name}
              pricingOptions={space.pricingOptions}
              capacity={space.capacity}
              minimumHours={space.minimumHours}
              maximumHours={space.maximumHours}
            />
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}

function Fact({ icon: Icon, label }: { icon: typeof Users; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="size-5 text-[#9b7900]" strokeWidth={1.8} />
      <span>{label}</span>
    </div>
  );
}
