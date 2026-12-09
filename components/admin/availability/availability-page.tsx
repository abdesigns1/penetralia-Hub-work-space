"use client";
import { useState } from "react";
import { Ban, CalendarDays } from "lucide-react";
import { createSpaceBlock, removeSpaceBlock } from "@/app/admin/(protected)/availability/actions";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import type { SpaceDetails } from "@/types/space";
type Booking = {
  id: string;
  booking_reference: string;
  space_id: string;
  customer_name: string;
  starts_at: string;
  ends_at: string;
  status: string;
};
type Block = {
  id: string;
  space_id: string | null;
  starts_at: string;
  ends_at: string;
  reason: string;
};
const date = (value: string) =>
  new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
export function AvailabilityPage({
  spaces,
  bookings,
  blocks,
}: {
  spaces: SpaceDetails[];
  bookings: Booking[];
  blocks: Block[];
}) {
  const [spaceId, setSpaceId] = useState("all");
  const names = new Map(spaces.map((s) => [s.id, s.name]));
  const visibleBookings = bookings.filter((b) => spaceId === "all" || b.space_id === spaceId);
  const visibleBlocks = blocks.filter(
    (b) => spaceId === "all" || !b.space_id || b.space_id === spaceId,
  );
  return (
    <main className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8">
      <AdminPageHeader
        title="Availability"
        description="Live reservations and closures from Supabase."
      />
      <section className="border-brand-brown/10 mt-7 rounded-2xl border bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Active reservations</h2>
            <p className="text-brand-brown/45 mt-1 text-xs">
              Pending manual payments and confirmed bookings that currently reserve a space.
            </p>
          </div>
          <select
            value={spaceId}
            onChange={(e) => setSpaceId(e.target.value)}
            className="border-brand-brown/20 h-10 rounded-md border px-3 text-sm"
          >
            <option value="all">All spaces</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-5 space-y-3">
          {visibleBookings.length === 0 ? (
            <Empty text="No active bookings yet." />
          ) : (
            visibleBookings.map((b) => (
              <article
                key={b.id}
                className="bg-brand-cream flex flex-wrap justify-between gap-3 rounded-lg p-4 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {names.get(b.space_id)} · {b.customer_name}
                  </p>
                  <p className="text-brand-brown/50 mt-1">{b.booking_reference}</p>
                </div>
                <div className="text-right">
                  <p>{date(b.starts_at)}</p>
                  <p className="text-brand-brown/50 mt-1">
                    to {date(b.ends_at)} · {b.status.replaceAll("_", " ")}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="border-brand-brown/10 rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-semibold">
            <Ban className="size-4" />
            Block a period
          </h2>
          <form action={createSpaceBlock} className="mt-5 grid gap-4">
            <select
              name="space_id"
              className="border-brand-brown/20 h-11 rounded-md border px-3 text-sm"
            >
              <option value="">All spaces</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              name="starts_at"
              type="datetime-local"
              required
              className="border-brand-brown/20 h-11 rounded-md border px-3 text-sm"
            />
            <input
              name="ends_at"
              type="datetime-local"
              required
              className="border-brand-brown/20 h-11 rounded-md border px-3 text-sm"
            />
            <input
              name="reason"
              required
              placeholder="Reason (maintenance, holiday…)"
              className="border-brand-brown/20 h-11 rounded-md border px-3 text-sm"
            />
            <Button type="submit" className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]">
              <CalendarDays />
              Save blocked period
            </Button>
          </form>
        </section>
        <section className="border-brand-brown/10 rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Blocked periods</h2>
          <div className="mt-5 space-y-3">
            {visibleBlocks.length === 0 ? (
              <Empty text="No blocked periods." />
            ) : (
              visibleBlocks.map((b) => (
                <article key={b.id} className="bg-brand-cream rounded-lg p-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {b.space_id ? names.get(b.space_id) : "All spaces"} · {b.reason}
                      </p>
                      <p className="text-brand-brown/50 mt-1">
                        {date(b.starts_at)} — {date(b.ends_at)}
                      </p>
                    </div>
                    <form action={removeSpaceBlock}>
                      <input type="hidden" name="id" value={b.id} />
                      <button className="text-xs text-red-700">Remove</button>
                    </form>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <div className="border-brand-brown/10 text-brand-brown/50 rounded-lg border border-dashed px-4 py-8 text-center text-sm">
      {text}
    </div>
  );
}
