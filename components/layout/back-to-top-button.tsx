"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const visibilityThreshold = 500;

export function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setIsVisible(window.scrollY > visibilityThreshold);

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });

    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={isVisible ? 0 : -1}
      className={`bg-brand-yellow text-brand-black hover:bg-brand-black hover:text-brand-yellow focus-visible:ring-brand-yellow fixed right-5 bottom-5 z-50 grid size-12 place-items-center rounded-full shadow-[0_12px_30px_rgba(17,17,17,0.24)] transition-[opacity,transform,background-color,color] duration-300 focus-visible:ring-2 focus-visible:ring-offset-2 sm:right-7 sm:bottom-7 sm:size-13 ${
        isVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <ArrowUp className="size-5" aria-hidden="true" />
    </button>
  );
}
