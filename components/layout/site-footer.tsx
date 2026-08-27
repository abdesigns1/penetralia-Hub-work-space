import Link from "next/link";

import { BrandMark } from "@/components/layout/site-header";

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-[#2a0e03] text-white/65">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-12 border-b border-white/10 pb-14 md:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <BrandMark light />
            <p className="mt-6 max-w-xs text-sm leading-6">
              Curated environments designed to elevate your focus, facilitate collaboration, and
              inspire your best work.
            </p>
          </div>
          <FooterColumn
            title="Spaces"
            links={["Workspaces", "Meeting Rooms", "Podcast Studios", "Event Spaces"]}
          />
          <FooterColumn
            title="Company"
            links={["About Us", "How It Works", "Careers", "Contact"]}
          />
          <div>
            <p className="eyebrow text-brand-yellow">Newsletter</p>
            <p className="mt-4 text-sm leading-6">
              Subscribe for updates on new spaces and exclusive offers.
            </p>
            <div className="mt-8 border-b border-white/25 pb-3 text-sm text-white/40">
              Email address <span className="float-right">→</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4 pt-8 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 The Penetralia Hub. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="#">Privacy Policy</Link>
            <Link href="/policies/cancellations">Cancellation & Refund Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: readonly string[] }) {
  return (
    <div>
      <p className="eyebrow text-brand-yellow">{title}</p>
      <ul className="mt-4 space-y-3 text-sm">
        {links.map((link) => (
          <li key={link}>
            <Link href="#" className="transition-colors hover:text-white">
              {link}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
