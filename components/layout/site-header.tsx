import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Spaces", href: "/spaces" },
  { label: "About", href: "/#about" },
  { label: "How it works", href: "/#process" },
  { label: "Contact", href: "/#contact" },
] as const;

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className="relative block h-12 w-[102px] transition-transform hover:scale-[1.02] sm:h-14 sm:w-[119px]"
      aria-label="The Penetralia Hub home"
    >
      <Image
        src={light ? "/icons/pen logo 2.png" : "/icons/Pen logo 1.png"}
        alt="The Penetralia Hub"
        fill
        sizes="119px"
        className="object-contain"
        priority
      />
    </Link>
  );
}

export function SiteHeader({ appearance = "overlay" }: { appearance?: "overlay" | "light" }) {
  const isOverlay = appearance === "overlay";

  return (
    <header
      className={`${isOverlay ? "absolute border-white/15" : "border-brand-brown/10 bg-brand-cream relative"} inset-x-0 top-0 z-30 border-b`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <BrandMark light={isOverlay} />
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`hover:text-brand-yellow text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors ${isOverlay ? "text-white/80" : "text-brand-brown/75"}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button
            asChild
            className={`h-10 rounded-full px-5 text-xs font-bold ${isOverlay ? "text-brand-black hover:bg-brand-yellow bg-white" : "bg-brand-white text-brand-black hover:bg-brand-yellow shadow-sm"}`}
          >
            <Link href="/spaces">Book now</Link>
          </Button>
          <details className="group relative lg:hidden">
            <summary
              className={`grid size-10 cursor-pointer list-none place-items-center rounded-full marker:hidden ${isOverlay ? "text-white hover:bg-white/10" : "text-brand-black hover:bg-brand-brown/5"}`}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </summary>
            <nav
              className="bg-brand-black/95 absolute top-12 right-0 flex w-56 flex-col overflow-hidden rounded-2xl border border-white/10 p-2 shadow-2xl backdrop-blur"
              aria-label="Mobile navigation"
            >
              {navigation.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
