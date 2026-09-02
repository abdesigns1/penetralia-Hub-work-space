import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublishedSpaces } from "@/lib/spaces";

export const metadata: Metadata = {
  title: "Spaces — Penetralia Hub",
  description:
    "Explore workspaces, meeting rooms, studios, training rooms, and event spaces at Penetralia Hub.",
};

export default async function SpacesPage() {
  const spaceList = await getPublishedSpaces();
  return (
    <main className="bg-brand-cream">
      <SiteHeader appearance="light" />
      <section className="section-shell pt-16 pb-16 sm:pt-24 lg:pb-24">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
          <div>
            <p className="eyebrow text-brand-yellow">Explore our spaces</p>
            <h1 className="mt-5 max-w-3xl text-5xl leading-[.98] font-semibold tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              A better place for every kind of work.
            </h1>
          </div>
          <p className="text-brand-brown/60 max-w-xl text-base leading-7 lg:justify-self-end">
            From quiet private offices to fully equipped studios and flexible event rooms, choose
            the environment that fits what you need to accomplish.
          </p>
        </div>
      </section>
      <section className="section-shell pb-24 lg:pb-32">
        <div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {spaceList.map((space) => (
            <article key={space.slug}>
              <Link
                href={`/spaces/${space.slug}`}
                className="group block"
                aria-label={`View ${space.name}`}
              >
                <div className="bg-brand-brown/5 relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image
                    src={space.images[0].src}
                    alt={space.images[0].alt}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span className="text-brand-black group-hover:bg-brand-yellow absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white shadow-sm transition">
                    <ArrowUpRight className="size-4" />
                  </span>
                </div>
                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-extrabold tracking-[.16em] text-[#9b7900] uppercase">
                      {space.category}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight">{space.name}</h2>
                    <p className="text-brand-brown/50 mt-2 flex items-center gap-1.5 text-xs">
                      <Users className="size-3.5" /> Up to {space.capacity} guests
                    </p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap">
                    {space.pricePerHour > 0 ? (
                      <>
                        ₦{space.pricePerHour.toLocaleString("en-NG")}
                        <span className="text-brand-brown/45 font-normal">/hr</span>
                      </>
                    ) : (
                      "Contact for pricing"
                    )}
                  </p>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
