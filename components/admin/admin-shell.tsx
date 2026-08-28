import Image from "next/image";
import Link from "next/link";
import { Bell, CircleHelp, LogOut, Menu, Plus } from "lucide-react";

import { logout } from "@/app/admin/login/actions";
import { AdminNavigation } from "@/components/admin/admin-navigation";
import { Button } from "@/components/ui/button";
import type { AdminProfile } from "@/lib/auth/require-admin";

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminProfile;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#fbfaf7] lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#2f312e] px-6 py-7 text-white lg:flex">
        <AdminMark />
        <nav className="mt-12 space-y-2" aria-label="Admin navigation">
          <AdminNavigation />
        </nav>
        <div className="mt-auto">
          <AdminIdentity admin={admin} />
          <Button
            asChild
            className="bg-brand-yellow text-brand-black mt-4 h-10 w-full rounded-md text-[11px] font-semibold tracking-[0.1em] hover:bg-[#ddb000]"
          >
            <Link href="/admin/spaces/new">
              <Plus /> Add New Space
            </Link>
          </Button>
          <form action={logout}>
            <button
              type="submit"
              className="mt-4 flex w-full items-center justify-center gap-2 text-xs text-white/45 transition hover:text-white"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <header className="border-brand-brown/10 bg-brand-cream/95 sticky top-0 z-30 flex h-16 items-center justify-between border-b px-5 backdrop-blur sm:px-8">
        <div className="lg:hidden">
          <MobileNavigation admin={admin} />
        </div>
        <div className="text-brand-brown/75 ml-auto flex items-center gap-4">
          <Bell className="size-5" />
          <CircleHelp className="size-5" />
          <span className="bg-brand-brown relative block size-9 overflow-hidden rounded-full">
            <Image
              src="/icons/pen logo 2.png"
              alt="The Penetralia Hub"
              fill
              sizes="36px"
              className="object-cover object-top"
            />
          </span>
        </div>
      </header>
      {children}
    </div>
  );
}

function MobileNavigation({ admin }: { admin: AdminProfile }) {
  return (
    <details className="group relative">
      <summary className="bg-brand-brown grid size-10 cursor-pointer list-none place-items-center rounded-full text-white marker:hidden">
        <Menu className="size-5" />
      </summary>
      <div className="absolute top-12 left-0 w-72 rounded-xl bg-[#2f312e] p-4 text-white shadow-2xl">
        <AdminMark />
        <nav className="mt-5 space-y-1">
          <AdminNavigation mobile />
        </nav>
        <div className="mt-5 border-t border-white/10 pt-4">
          <AdminIdentity admin={admin} />
          <form action={logout}>
            <button
              type="submit"
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-white/10 text-sm font-semibold text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </details>
  );
}

function AdminMark() {
  return (
    <Link
      href="/admin"
      className="relative block h-14 w-[119px]"
      aria-label="The Penetralia Hub admin dashboard"
    >
      <Image
        src="/icons/pen logo 2.png"
        alt="The Penetralia Hub"
        fill
        sizes="119px"
        className="object-contain"
        priority
      />
    </Link>
  );
}

function AdminIdentity({ admin }: { admin: AdminProfile }) {
  return (
    <div className="rounded-md bg-[#51463d] p-4">
      <div className="flex items-center gap-3">
        <span className="bg-brand-cream relative block size-9 shrink-0 overflow-hidden rounded-full">
          <Image
            src="/icons/Pen logo 1.png"
            alt="The Penetralia Hub"
            fill
            sizes="36px"
            className="object-cover object-top"
          />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{admin.fullName}</p>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-white/55 uppercase">
            {admin.role === "owner" ? "Owner · Super Admin" : "Administrator"}
          </p>
        </div>
      </div>
    </div>
  );
}
