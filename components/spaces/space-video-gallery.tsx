"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

interface SpaceVideo {
  src: string;
  alt: string;
}

export function SpaceVideoGallery({
  videos,
  spaceName,
}: {
  videos: readonly SpaceVideo[];
  spaceName: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const playerRef = useRef<HTMLVideoElement>(null);

  const showVideo = (index: number) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const previous = useCallback(() => {
    setActiveIndex((current) => (current - 1 + videos.length) % videos.length);
  }, [videos.length]);

  const next = useCallback(() => {
    setActiveIndex((current) => (current + 1) % videos.length);
  }, [videos.length]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [next, open, previous]);

  function changeOpen(nextOpen: boolean) {
    if (!nextOpen) playerRef.current?.pause();
    setOpen(nextOpen);
  }

  return (
    <>
      <section className="mt-10" aria-labelledby="space-videos-title">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="booking-label text-[#927100]">Walk through the space</p>
            <h2 id="space-videos-title" className="mt-2 text-2xl font-semibold tracking-tight">
              See {spaceName} in motion
            </h2>
          </div>
          <p className="text-brand-brown/45 hidden text-xs sm:block">Select a video to expand</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {videos.map((video, index) => (
            <button
              key={video.src}
              type="button"
              onClick={() => showVideo(index)}
              className="group focus-visible:ring-brand-yellow relative aspect-video overflow-hidden rounded-2xl bg-black text-left shadow-sm focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none"
              aria-label={`Play ${video.alt} in full view`}
            >
              <video
                src={video.src}
                className="pointer-events-none h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-[1.02] group-hover:opacity-75"
                muted
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-black/10" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="group-hover:bg-brand-yellow group-hover:text-brand-black grid size-16 place-items-center rounded-full border border-white/30 bg-white/95 text-black shadow-xl transition duration-300 group-hover:scale-105">
                  <Play className="ml-1 size-6 fill-current" />
                </span>
              </span>
              <span className="absolute right-5 bottom-5 left-5 flex items-center justify-between gap-3 text-white">
                <span className="truncate text-sm font-semibold">{video.alt}</span>
                <span className="shrink-0 text-[10px] font-bold tracking-[.14em] uppercase">
                  Watch video
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent
          showCloseButton={false}
          className="inset-0 top-0 left-0 h-dvh w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 bg-[#080808] p-0 text-white shadow-none sm:max-w-none"
        >
          <DialogTitle className="sr-only">{videos[activeIndex].alt}</DialogTitle>
          <DialogDescription className="sr-only">
            Video {activeIndex + 1} of {videos.length}. Use the video controls for full playback.
          </DialogDescription>

          <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-5 pt-5 pb-14 sm:px-8">
            <div>
              <p className="text-[10px] font-bold tracking-[.16em] text-white/50 uppercase">
                {activeIndex + 1} / {videos.length}
              </p>
              <p className="mt-1 max-w-[70vw] truncate text-sm font-semibold">
                {videos[activeIndex].alt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => changeOpen(false)}
              className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="Close video"
            >
              <X className="size-5" />
            </button>
          </header>

          <div className="relative flex h-dvh w-full items-center justify-center px-3 py-20 sm:px-16">
            <video
              ref={playerRef}
              key={videos[activeIndex].src}
              src={videos[activeIndex].src}
              className="max-h-full max-w-full bg-black object-contain shadow-2xl"
              controls
              autoPlay
              playsInline
              preload="metadata"
            >
              Your browser does not support video playback.
            </video>

            {videos.length > 1 ? (
              <>
                <VideoNavigationButton direction="previous" onClick={previous} />
                <VideoNavigationButton direction="next" onClick={next} />
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function VideoNavigationButton({
  direction,
  onClick,
}: {
  direction: "previous" | "next";
  onClick: () => void;
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 sm:size-12 ${
        direction === "previous" ? "left-2 sm:left-5" : "right-2 sm:right-5"
      }`}
      aria-label={`${direction === "previous" ? "Previous" : "Next"} video`}
    >
      <Icon className="size-6" />
    </button>
  );
}
