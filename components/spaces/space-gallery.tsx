"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, GalleryHorizontalEnd, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface GalleryImage {
  src: string;
  alt: string;
}

export function SpaceGallery({
  images,
  spaceName,
}: {
  images: readonly GalleryImage[];
  spaceName: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const showImage = (index: number) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const previous = useCallback(() => {
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  }, [images.length]);

  const next = useCallback(() => {
    setActiveIndex((current) => (current + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [next, open, previous]);

  return (
    <>
      <section
        aria-label={`${spaceName} photo gallery`}
        className="grid gap-5 sm:grid-cols-2 lg:h-[clamp(440px,40vw,585px)] lg:grid-cols-[2.05fr_1fr] lg:grid-rows-2"
      >
        <GalleryButton
          image={images[0]}
          onClick={() => showImage(0)}
          className="h-[360px] sm:col-span-2 sm:h-[460px] lg:col-span-1 lg:row-span-2 lg:h-full"
          priority
        />
        {images.slice(1, 3).map((image, index) => (
          <GalleryButton
            key={image.src}
            image={image}
            onClick={() => showImage(index + 1)}
            className="h-[220px] sm:h-[250px] lg:h-full"
          >
            {index === 1 ? (
              <span className="text-brand-black group-hover:bg-brand-yellow absolute right-5 bottom-5 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[10px] font-extrabold tracking-[.14em] uppercase shadow-lg transition">
                <GalleryHorizontalEnd className="size-4" /> View all photos
              </span>
            ) : null}
          </GalleryButton>
        ))}
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="inset-0 top-0 left-0 h-dvh w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 bg-[#0c0c0c] p-0 text-white shadow-none sm:max-w-none"
        >
          <DialogTitle className="sr-only">{spaceName} photo gallery</DialogTitle>
          <DialogDescription className="sr-only">
            Photo {activeIndex + 1} of {images.length}. Use the arrow keys or controls to navigate.
          </DialogDescription>

          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-5 pt-5 pb-12 sm:px-8">
            <p className="text-xs font-semibold tracking-[.12em] text-white/70">
              {activeIndex + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="Close photo gallery"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="relative h-[calc(100dvh-112px)] w-full">
            <Image
              src={images[activeIndex].src}
              alt={images[activeIndex].alt}
              fill
              priority
              sizes="100vw"
              className="object-contain px-3 py-16 sm:px-16"
            />
            {images.length > 1 ? (
              <>
                <LightboxControl direction="previous" onClick={previous}>
                  <ChevronLeft />
                </LightboxControl>
                <LightboxControl direction="next" onClick={next}>
                  <ChevronRight />
                </LightboxControl>
              </>
            ) : null}
          </div>

          <div className="flex h-28 items-center justify-center gap-2 overflow-x-auto border-t border-white/10 bg-black/30 px-4">
            {images.map((image, index) => (
              <button
                key={image.src}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition",
                  activeIndex === index
                    ? "border-brand-yellow opacity-100"
                    : "border-transparent opacity-50 hover:opacity-85",
                )}
                aria-label={`Show photo ${index + 1}`}
                aria-current={activeIndex === index}
              >
                <Image src={image.src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function GalleryButton({
  image,
  onClick,
  className,
  priority = false,
  children,
}: {
  image: GalleryImage;
  onClick: () => void;
  className?: string;
  priority?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group bg-brand-brown/5 focus-visible:ring-brand-yellow relative block w-full cursor-zoom-in overflow-hidden rounded-[24px] text-left focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none",
        className,
      )}
      aria-label={`Open photo: ${image.alt}`}
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        priority={priority}
        sizes="(min-width: 1024px) 66vw, 100vw"
        className="object-cover transition duration-500 group-hover:scale-[1.015]"
      />
      <span
        className="absolute inset-0 bg-black/0 transition group-hover:bg-black/[.04]"
        aria-hidden="true"
      />
      {children}
    </button>
  );
}

function LightboxControl({
  direction,
  onClick,
  children,
}: {
  direction: "previous" | "next";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 sm:size-12",
        direction === "previous" ? "left-3 sm:left-6" : "right-3 sm:right-6",
      )}
      aria-label={`${direction === "previous" ? "Previous" : "Next"} photo`}
    >
      {children}
    </button>
  );
}
