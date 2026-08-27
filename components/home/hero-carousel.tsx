"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const heroSlides = [
  {
    src: "/images/home/hero.png",
    position: "object-center",
  },
  {
    src: "/images/home/coworking.png",
    position: "object-center",
  },
  {
    src: "/images/spaces/executive-main.png",
    position: "object-center",
  },
  {
    src: "/images/home/training.png",
    position: "object-center",
  },
] as const;

const slideDuration = 6500;

export function HeroCarousel() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches) return;

    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, slideDuration);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-0" aria-hidden="true">
      {heroSlides.map((slide, index) => (
        <Image
          key={slide.src}
          src={slide.src}
          alt=""
          fill
          priority={index === 0}
          loading={index === 0 ? undefined : "eager"}
          sizes="100vw"
          className={`${slide.position} object-cover transition-opacity duration-[1800ms] ease-in-out ${
            index === activeSlide ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </div>
  );
}
