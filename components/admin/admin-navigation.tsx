"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CreditCard, DoorOpen, LayoutDashboard, Settings } from "lucide-react";

import { cn } from "@/lib/utils";

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Bookings", href: "/admin/bookings", icon: CalendarDays },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Spaces", href: "/admin/spaces", icon: DoorOpen },
  { label: "Availability", href: "/admin/availability", icon: CalendarDays },
  { label: "Settings", href: "/admin/settings", icon: Settings },
] as const;

export function AdminNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  return navigation.map(({ label, href, icon: Icon }) => {
    const isActive = href === "/admin" ? pathname === href : pathname.startsWith(href);

    return (
      <Link
        key={label}
        href={href}
        onClick={(event) => {
          if (mobile) event.currentTarget.closest("details")?.removeAttribute("open");
        }}
        className={cn(
          "flex items-center gap-3 rounded-md font-semibold transition",
          mobile ? "px-3 py-3 text-sm" : "h-11 px-4 text-xs tracking-[0.08em]",
          isActive
            ? "bg-brand-yellow text-brand-black"
            : "text-white/75 hover:bg-white/8 hover:text-white",
        )}
      >
        <Icon className={mobile ? "size-4" : "size-5"} strokeWidth={1.8} />
        {label}
      </Link>
    );
  });
}
