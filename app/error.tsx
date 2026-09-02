"use client";

import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f8f5ef] px-5 py-16">
      <section className="w-full max-w-lg rounded-3xl border border-black/8 bg-white p-8 text-center shadow-xl sm:p-12">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-[#171512]">
          This page could not be opened
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#6f685f]">
          Please check your connection and try again. If the problem continues, refresh the page.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={reset}
            className="bg-[#f9c515] text-black hover:bg-[#dfb20e]"
          >
            Try again
          </Button>
          <Button type="button" variant="outline" onClick={() => window.location.reload()}>
            Refresh page
          </Button>
        </div>
      </section>
    </main>
  );
}
