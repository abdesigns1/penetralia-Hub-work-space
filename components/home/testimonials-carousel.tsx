import Link from "next/link";
import { BadgeCheck, ExternalLink, Star } from "lucide-react";

import { testimonials } from "@/components/home/data";

const googleReviewsUrl = "https://www.google.com/search?q=penetralia+hub";

function TestimonialCard({ testimonial }: { testimonial: (typeof testimonials)[number] }) {
  return (
    <figure className="border-brand-brown/10 flex min-h-[300px] w-[min(82vw,390px)] shrink-0 flex-col justify-between rounded-2xl border bg-white p-7 shadow-[0_12px_35px_rgba(43,33,24,0.04)] sm:w-[420px] sm:p-8">
      <div>
        <div className="flex gap-1" aria-label="Five out of five stars">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              aria-hidden="true"
              className="fill-brand-yellow text-brand-yellow size-4"
            />
          ))}
        </div>
        <blockquote className="text-brand-brown/70 mt-7 text-[15px] leading-7 sm:text-base">
          “{testimonial.quote}”
        </blockquote>
      </div>

      <figcaption className="mt-10 flex items-center gap-3">
        <span className="bg-brand-cream grid size-11 place-items-center rounded-full">
          <span className="text-lg font-bold text-[#4285f4]" aria-hidden="true">
            G
          </span>
        </span>
        <span>
          <strong className="block text-sm font-semibold">Google reviewer</strong>
          <span className="text-brand-brown/45 text-xs">{testimonial.role}</span>
        </span>
      </figcaption>
    </figure>
  );
}

export function TestimonialsCarousel() {
  return (
    <section className="py-24 lg:py-28" aria-labelledby="testimonials-title">
      <div data-reveal className="section-shell text-center">
        <p className="eyebrow text-brand-yellow">Customer stories</p>
        <h2 id="testimonials-title" className="section-title mt-4">
          Trusted by creators and teams.
        </h2>
        <p className="section-copy mx-auto mt-5 max-w-xl">
          Real experiences from people who have worked, met, and created at The Penetralia Hub.
        </p>
      </div>

      <div
        data-reveal="scale"
        className="testimonial-carousel mt-12 overflow-hidden"
        role="region"
        aria-label="Customer reviews"
      >
        <div className="testimonial-track flex w-max">
          {[false, true].map((isDuplicate) => (
            <div
              key={String(isDuplicate)}
              className="testimonial-group flex gap-5 pr-5"
              aria-hidden={isDuplicate || undefined}
            >
              {testimonials.map((testimonial) => (
                <TestimonialCard
                  key={`${testimonial.id}-${isDuplicate}`}
                  testimonial={testimonial}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div data-reveal className="section-shell mt-10 flex justify-center">
        <Link
          href={googleReviewsUrl}
          target="_blank"
          rel="noreferrer"
          className="border-brand-brown/10 hover:border-brand-yellow hover:bg-brand-yellow/5 inline-flex items-center gap-3 rounded-full border bg-white px-5 py-3 text-sm transition-colors"
        >
          <BadgeCheck className="size-5 text-[#4285f4]" aria-hidden="true" />
          <span>
            <strong className="font-semibold">See verified reviews on Google</strong>
            <span className="text-brand-brown/50 ml-2 hidden sm:inline">View the live listing</span>
          </span>
          <ExternalLink className="text-brand-brown/45 size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
