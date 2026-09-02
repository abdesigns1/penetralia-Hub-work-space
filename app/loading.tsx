import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="fixed inset-0 z-[100] grid place-items-center bg-[#f8f5ef]/80 backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-black/8 bg-white px-8 py-6 shadow-xl">
        <LoaderCircle className="size-8 animate-spin text-[#d6aa00]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#171512]">Loading…</p>
      </div>
    </div>
  );
}
