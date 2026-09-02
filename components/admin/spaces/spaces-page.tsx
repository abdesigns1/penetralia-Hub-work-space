"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DoorOpen, Eye, MoreHorizontal, Plus, Search, Star, UsersRound } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { setSpaceStatus } from "@/app/admin/(protected)/spaces/actions";
import { Button } from "@/components/ui/button";
import type { SpaceDetails } from "@/types/space";
import { formatPricingOption, getPrimaryPricingOption } from "@/lib/pricing";

export function SpacesPage({ spaces }: { spaces: SpaceDetails[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const filteredSpaces = useMemo(() => {
    const search = query.trim().toLowerCase();
    return spaces.filter(
      (space) =>
        (!search ||
          space.name.toLowerCase().includes(search) ||
          space.category.toLowerCase().includes(search)) &&
        (category === "all" || space.category === category),
    );
  }, [category, query, spaces]);

  function toggleStatus(space: SpaceDetails) {
    startTransition(async () => {
      const result = await setSpaceStatus(
        space.id,
        space.status === "published" ? "inactive" : "published",
      );
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8">
      <AdminPageHeader
        title="Spaces"
        description="Manage the spaces shown on the public website, their pricing, capacity, and publication status."
        actions={
          <Button asChild className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]">
            <Link href="/admin/spaces/new">
              <Plus /> Add New Space
            </Link>
          </Button>
        }
      />

      <section className="mt-7 grid gap-4 sm:grid-cols-3">
        <SpaceMetric label="Total Spaces" value={String(spaces.length)} icon={DoorOpen} />
        <SpaceMetric
          label="Active Spaces"
          value={String(spaces.filter((space) => space.status === "published").length)}
          icon={Eye}
        />
        <SpaceMetric
          label="Featured"
          value={String(spaces.filter((space) => space.featured).length)}
          icon={Star}
        />
      </section>

      {message ? (
        <p className="mt-4 text-sm" role="status">
          {message}
        </p>
      ) : null}

      <div className="border-brand-brown/10 mt-7 flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search spaces</span>
          <Search className="text-brand-brown/40 absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="border-brand-brown/20 focus:border-brand-yellow h-10 w-full rounded-md border bg-white pr-3 pl-10 text-sm outline-none"
            placeholder="Search spaces or categories..."
          />
        </label>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="border-brand-brown/20 h-10 rounded-md border bg-white px-3 text-sm outline-none"
        >
          <option value="all">All categories</option>
          {[...new Set(spaces.map((space) => space.category))].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <div className="bg-brand-cream flex rounded-md p-1">
          <button
            type="button"
            onClick={() => setView("grid")}
            className={`rounded px-3 py-1.5 text-xs ${view === "grid" ? "bg-white shadow-sm" : "text-brand-brown/50"}`}
          >
            Grid
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={`rounded px-3 py-1.5 text-xs ${view === "table" ? "bg-white shadow-sm" : "text-brand-brown/50"}`}
          >
            Table
          </button>
        </div>
      </div>

      {view === "grid" ? (
        <section className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredSpaces.map((space) => {
            const isInactive = space.status !== "published";
            return (
              <article
                key={space.slug}
                className="border-brand-brown/10 overflow-hidden rounded-2xl border bg-white shadow-sm"
              >
                <div className="relative aspect-[16/9]">
                  <Image
                    src={space.images[0].src}
                    alt={space.images[0].alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute top-3 right-3 flex gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${isInactive ? "bg-stone-100 text-stone-600" : "bg-emerald-50 text-emerald-700"}`}
                    >
                      {isInactive ? "Inactive" : "Active"}
                    </span>
                    {space.featured ? (
                      <span className="bg-brand-yellow rounded-full px-2.5 py-1 text-[10px] font-semibold">
                        Featured
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-bold tracking-wider text-[#806300] uppercase">
                    {space.category}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">{space.name}</h2>
                  <div className="text-brand-brown/55 mt-4 flex items-center gap-5 text-xs">
                    <span className="flex items-center gap-1.5">
                      <UsersRound className="size-4" /> {space.capacity} guests
                    </span>
                    <span>
                      {formatPricingOption(
                        getPrimaryPricingOption(space.pricingOptions),
                        "Not set",
                      )}
                    </span>
                  </div>
                  <div className="border-brand-brown/10 mt-5 flex items-center gap-2 border-t pt-4">
                    <Button asChild variant="outline" size="sm" className="flex-1 bg-white">
                      <Link href={`/admin/spaces/${space.slug}`}>Manage Space</Link>
                    </Button>
                    <button
                      type="button"
                      aria-label={`${isInactive ? "Activate" : "Deactivate"} ${space.name}`}
                      onClick={() => toggleStatus(space)}
                      disabled={pending}
                      className="border-brand-brown/15 grid size-8 place-items-center rounded-md border"
                    >
                      <MoreHorizontal className="size-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="border-brand-brown/10 mt-5 overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="text-brand-brown/60 bg-[#fcfbf8] text-[11px] uppercase">
              <tr>
                {["Space", "Category", "Capacity", "Rate", "Status", "Action"].map((heading) => (
                  <th key={heading} className="px-6 py-4">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-brand-brown/10 divide-y">
              {filteredSpaces.map((space) => (
                <tr key={space.slug}>
                  <td className="px-6 py-4 font-medium">{space.name}</td>
                  <td className="text-brand-brown/60 px-6 py-4">{space.category}</td>
                  <td className="px-6 py-4">{space.capacity}</td>
                  <td className="px-6 py-4">
                    {formatPricingOption(getPrimaryPricingOption(space.pricingOptions), "Not set")}
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                      {space.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/spaces/${space.slug}`}>Manage Space</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}

function SpaceMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof DoorOpen;
}) {
  return (
    <article className="border-brand-brown/10 flex items-center gap-4 rounded-xl border bg-white p-5 shadow-sm">
      <span className="bg-brand-yellow/15 grid size-11 place-items-center rounded-xl text-[#806300]">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-brand-brown/50 mt-1 text-xs">{label}</p>
      </div>
    </article>
  );
}
