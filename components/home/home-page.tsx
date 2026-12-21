import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Coffee,
  Headphones,
  Monitor,
  Sparkles,
  Users,
  Wifi,
} from "lucide-react";

import { faqs } from "@/components/home/data";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { TestimonialsCarousel } from "@/components/home/testimonials-carousel";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { BookingSearch } from "@/components/home/booking-search";
import { formatPricingOption, getPrimaryPricingOption } from "@/lib/pricing";

import type { SpaceDetails } from "@/types/space";

export function HomePage({ spaces }: { spaces: SpaceDetails[] }) {
  return (
    <main className="bg-brand-cream overflow-hidden">
      <HeroSection spaces={spaces} />
      <CategoriesSection />
      <FeaturedSection spaces={spaces.filter((space) => space.featured).slice(0, 3)} />
      <AudienceSection />
      <ProcessSection />
      <ExperienceSection />
      <TestimonialsCarousel />
      <CallToAction />
      <FaqSection />
      <SiteFooter />
    </main>
  );
}

function HeroSection({ spaces }: { spaces: SpaceDetails[] }) {
  return (
    <section className="bg-brand-black relative min-h-[760px] text-white lg:min-h-[820px]">
      <HeroCarousel />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-black/55" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 z-[2] bg-[linear-gradient(90deg,rgba(17,17,17,.55),rgba(17,17,17,.16)_65%,transparent),linear-gradient(0deg,rgba(17,17,17,.72),transparent_58%)]"
        aria-hidden="true"
      />
      <SiteHeader />
      <div className="relative z-10 mx-auto flex min-h-[650px] max-w-7xl items-center px-5 pt-28 pb-12 sm:min-h-[700px] sm:px-8 sm:pb-28 lg:min-h-[760px] lg:px-12">
        <div className="max-w-3xl">
          <p className="eyebrow text-brand-yellow mb-6">Work. Create. Connect.</p>
          <h1 className="max-w-3xl text-5xl leading-[.96] font-semibold tracking-[-0.055em] text-balance sm:text-6xl lg:text-[88px]">
            Spaces Made for
            <br />
            Ideas to Happen.
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
            Thoughtfully designed workspaces where focus, collaboration, and creativity come
            naturally.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="text-brand-black hover:bg-brand-yellow rounded-full bg-white px-7"
            >
              <Link href="/spaces">
                Explore spaces <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="rounded-full px-7 text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="#process">How it works</Link>
            </Button>
          </div>
        </div>
      </div>
      <BookingBar spaces={spaces} />
    </section>
  );
}

function BookingBar({ spaces }: { spaces: SpaceDetails[] }) {
  return (
    <div className="relative z-20 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-8 md:absolute md:inset-x-0 md:bottom-0 md:pb-6">
      <BookingSearch
        spaces={spaces.map(
          ({ id, name, slug, capacity, pricingOptions, minimumHours, maximumHours }) => ({
            id,
            name,
            slug,
            capacity,
            pricingOptions,
            minimumHours,
            maximumHours,
          }),
        )}
      />
    </div>
  );
}

function CategoriesSection() {
  return (
    <section id="about" className="section-shell py-24 lg:py-32">
      <div className="grid gap-8 lg:grid-cols-[.7fr_1.3fr]">
        <p data-reveal="left" className="eyebrow text-brand-yellow">
          Spaces for modern work
        </p>
        <div data-reveal="right">
          <h2 className="section-title max-w-2xl">
            Flexible spaces designed for people who need more than just four walls.
          </h2>
          <p className="section-copy mt-5 max-w-xl">
            We believe your environment dictates your output. The Penetralia Hub offers
            architecturally considered spaces that remove friction, allowing you to focus purely on
            creation and connection.
          </p>
        </div>
      </div>
      <div className="mt-14 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <CategoryCard
          title="Workspaces & Offices"
          note="Focused spaces built for focused work."
          image="/images/home/IMG_0843.jpeg"
          className="min-h-[450px]"
          delay={0}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <CategoryCard
            title="Podcast Studios"
            note="Acoustically treated spaces."
            image="/images/home/WhatsApp Image 2026-06-19 at 12.37.03.jpeg"
            className="min-h-[215px]"
            delay={1}
          />
          <CategoryCard
            title="Training & Event Spaces"
            note="Workshops and gatherings."
            image="/images/home/IMG_0852.jpeg"
            className="min-h-[215px]"
            delay={2}
          />
        </div>
      </div>
    </section>
  );
}

function CategoryCard({
  title,
  note,
  image,
  className,
  delay,
}: {
  title: string;
  note: string;
  image: string;
  className: string;
  delay: number;
}) {
  return (
    <Link
      href="/spaces"
      data-reveal="scale"
      data-reveal-delay={delay}
      className={`group relative overflow-hidden rounded-2xl ${className}`}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 1024px) 66vw, 100vw"
        className="object-cover transition duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
        <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h3>
        <p className="mt-1 text-sm text-white/65">{note}</p>
      </div>
    </Link>
  );
}

function FeaturedSection({ spaces }: { spaces: SpaceDetails[] }) {
  return (
    <section className="border-brand-brown/5 border-y bg-white py-24">
      <div className="section-shell">
        <div data-reveal className="flex items-end justify-between">
          <div>
            <p className="eyebrow text-brand-yellow">Curated selection</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Featured Spaces
            </h2>
          </div>
          <Link href="/spaces" className="hidden items-center gap-2 text-sm font-semibold sm:flex">
            View all spaces <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {spaces.map((space, index) => (
            <article key={space.id} data-reveal data-reveal-delay={index}>
              <Link
                href={`/spaces/${space.slug}`}
                className="group relative block aspect-[4/3] overflow-hidden rounded-xl"
              >
                <Image
                  src={space.images[0].src}
                  alt={space.name}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
              </Link>
              <div className="mt-4 flex justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    <Link href={`/spaces/${space.slug}`}>{space.name}</Link>
                  </h3>
                  <p className="text-brand-brown/45 mt-1 text-[10px] font-bold tracking-[.13em] uppercase">
                    {space.category} · {space.location}
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  {formatPricingOption(getPrimaryPricingOption(space.pricingOptions))}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AudienceSection() {
  const groups = [
    { title: "Solo", text: "Dedicated desks and private focus rooms for individuals." },
    { title: "Small Teams", text: "Collaborative pods and meeting rooms for 2–8 people." },
    { title: "Groups", text: "Large assembly rooms and event spaces for up to 80 people." },
  ];
  return (
    <section className="bg-[#341204] py-24 text-white lg:py-28">
      <div className="section-shell grid items-center gap-14 lg:grid-cols-2">
        <div data-reveal="left">
          <p className="eyebrow text-brand-yellow">Tailored for you</p>
          <h2 className="section-title mt-5 max-w-md">Spaces that scale with your ambitions.</h2>
          <p className="mt-6 max-w-lg text-sm leading-7 text-white/55">
            Whether you need a quiet corner for deep work, a collaborative hub for your startup, or
            a professional setting for a client pitch, we have the perfect environment.
          </p>
        </div>
        <div data-reveal="right" className="space-y-3">
          {groups.map((group) => (
            <div
              key={group.title}
              className="rounded-xl border border-white/5 bg-white/[.07] p-6 transition-colors hover:bg-white/10"
            >
              <h3 className="font-semibold">{group.title}</h3>
              <p className="mt-2 text-sm text-white/55">{group.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  const steps = [
    {
      title: "Browse",
      text: "Explore our curated selection of premium spaces based on your specific needs.",
    },
    {
      title: "Book",
      text: "Reserve your chosen space by the hour, day, or week with secure payment.",
    },
    {
      title: "Access",
      text: "Receive a digital key for seamless contactless entry to your workspace.",
    },
    {
      title: "Create",
      text: "Step in, connect to ultra-fast Wi-Fi, and focus on doing your best work.",
    },
  ];
  return (
    <section id="process" className="section-shell py-24 lg:py-32">
      <div data-reveal className="text-center">
        <p className="eyebrow text-brand-yellow">The process</p>
        <h2 className="section-title mt-4">Seamless access in four steps.</h2>
      </div>
      <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <article
            key={step.title}
            data-reveal
            data-reveal-delay={index}
            className="border-brand-brown/15 border-t pt-5"
          >
            <p className="text-brand-brown/30 text-xs">0{index + 1}</p>
            <h3 className="mt-8 text-lg font-semibold">{step.title}</h3>
            <p className="section-copy mt-3">{step.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function ExperienceSection() {
  const amenities = [
    { icon: Wifi, label: "Fast Wi-Fi" },
    { icon: Coffee, label: "Premium Coffee" },
    { icon: Headphones, label: "Recording Services" },
    { icon: Monitor, label: "Secure Access" },
    { icon: Users, label: "AV Equipment" },
    { icon: Sparkles, label: "On-site Staff" },
  ];
  return (
    <section className="bg-white py-24">
      <div className="section-shell grid items-center gap-12 lg:grid-cols-2">
        <div data-reveal="left" className="relative min-h-[520px] overflow-hidden rounded-2xl">
          <Image
            src="/images/home/IMG_0843.jpeg"
            alt="Shared amenities at Penetralia Hub"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div data-reveal="right" className="lg:pl-10">
          <p className="eyebrow text-brand-yellow">The experience</p>
          <h2 className="section-title mt-5 max-w-xl">Everything you need, nothing you don’t.</h2>
          <p className="section-copy mt-6 max-w-lg">
            We’ve thoughtfully considered every detail of your environment so you can focus entirely
            on your work. From enterprise-grade connectivity to artisanal coffee, it’s all included.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {amenities.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="border-brand-brown/15 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold"
              >
                <Icon className="text-brand-brown/55 size-3.5" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="section-shell py-10 sm:py-14 lg:py-20">
      <div
        data-reveal="scale"
        className="bg-brand-brown relative isolate min-h-[560px] overflow-hidden rounded-[2rem] text-white shadow-[0_30px_80px_rgba(43,33,24,0.16)] sm:min-h-[540px] lg:min-h-[500px]"
      >
        <Image
          src="/images/home/IMG_0852.jpeg"
          alt="Training space at The Penetralia Hub"
          fill
          sizes="(max-width: 1280px) 100vw, 1184px"
          className="object-cover object-center lg:object-[70%_center]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(27,14,6,.96)_0%,rgba(27,14,6,.88)_40%,rgba(27,14,6,.36)_72%,rgba(27,14,6,.2)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(27,14,6,.68),transparent_55%)] lg:hidden" />

        <div className="relative flex min-h-[560px] flex-col justify-between p-7 sm:min-h-[540px] sm:p-10 lg:min-h-[500px] lg:p-14">
          <div className="max-w-xl">
            <div className="border-brand-yellow/30 bg-brand-yellow/10 text-brand-yellow inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[10px] font-bold tracking-[0.16em] uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Your next great workday starts here
            </div>

            <h2 className="mt-7 text-4xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-[58px]">
              Make room for your best ideas.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-white/70 sm:text-base">
              Find a thoughtfully designed workspace for focused work, team sessions, content
              creation, or your next event.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-brand-yellow text-brand-black hover:bg-brand-yellow/90 group h-13 rounded-full px-7 text-xs font-bold tracking-[0.12em] uppercase"
              >
                <Link href="/spaces">
                  Explore spaces
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-13 rounded-full border-white/25 bg-white/5 px-7 text-xs font-bold tracking-[0.12em] text-white uppercase backdrop-blur-sm hover:bg-white hover:text-black"
              >
                <Link href="/#contact">Talk to our team</Link>
              </Button>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/75">
            <span className="inline-flex items-center gap-2">
              <Wifi className="text-brand-yellow size-4" aria-hidden="true" />
              High-speed Wi-Fi
            </span>
            <span className="inline-flex items-center gap-2">
              <Users className="text-brand-yellow size-4" aria-hidden="true" />
              Spaces for every team
            </span>
            <span className="inline-flex items-center gap-2">
              <Coffee className="text-brand-yellow size-4" aria-hidden="true" />
              Ready when you arrive
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="section-shell py-24 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[.8fr_1.5fr]">
        <div data-reveal="left">
          <p className="eyebrow text-brand-yellow">Questions?</p>
          <h2 className="mt-4 text-3xl leading-none font-semibold tracking-tight sm:text-4xl">
            Frequently Asked
            <br />
            Questions
          </h2>
        </div>
        <div data-reveal="right" className="divide-brand-brown/10 divide-y">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium marker:hidden">
                {faq.question}
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="section-copy max-w-2xl pb-6">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
