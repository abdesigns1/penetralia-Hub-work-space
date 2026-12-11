import Link from "next/link";

import { BrandMark } from "@/components/layout/site-header";

const footerNavigation = [
  { label: "Home", href: "/" },
  { label: "Spaces", href: "/spaces" },
  { label: "About", href: "/#about" },
  { label: "How it works", href: "/#process" },
  { label: "Contact", href: "/#contact" },
] as const;

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-[#2a0e03] text-white/65">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid gap-10 border-b border-white/10 pb-12 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div data-reveal="left">
            <BrandMark light />
            <p className="mt-6 max-w-xs text-sm leading-6">
              Curated environments designed to elevate your focus, facilitate collaboration, and
              inspire your best work.
            </p>
          </div>
          <nav data-reveal="right" aria-label="Footer navigation" className="md:justify-self-end">
            <p className="eyebrow text-brand-yellow">Explore</p>
            <ul className="mt-5 flex max-w-md flex-wrap gap-x-7 gap-y-4 text-sm">
              {footerNavigation.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-4 pt-8 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 The Penetralia Hub. All rights reserved.</p>
          <Link href="/policies/cancellations" className="transition-colors hover:text-white">
            Cancellation &amp; Refund Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
