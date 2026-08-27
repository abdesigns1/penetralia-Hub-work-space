import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { BrandMark } from "@/components/layout/site-header";
import { getAdminProfile } from "@/lib/auth/require-admin";

export const metadata: Metadata = {
  title: "Admin Login — Penetralia Hub",
  description: "Secure administration console for Penetralia Hub.",
};

export default async function AdminLoginPage() {
  const admin = await getAdminProfile();
  if (admin) redirect("/admin");

  return (
    <main className="bg-brand-cream grid min-h-dvh lg:grid-cols-[1fr_1.04fr]">
      <section className="bg-brand-black relative hidden min-h-dvh overflow-hidden text-white lg:block">
        <Image
          src="/images/home/hero.png"
          alt="Penetralia Hub workspace interior"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,17,17,.58),rgba(17,17,17,.78))]" />
        <div className="relative z-10 flex h-full flex-col justify-between p-16 xl:p-20">
          <BrandMark light />
          <h1 className="max-w-md pb-4 text-5xl leading-[0.92] font-semibold tracking-[-0.06em] xl:text-6xl">
            Manage Your Spaces.
            <span className="mt-3 block text-white/55">Manage your Business.</span>
          </h1>
        </div>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="w-full max-w-[480px]">
          <div className="mb-10 lg:hidden">
            <BrandMark />
          </div>
          <div className="border-brand-brown/10 rounded-2xl border bg-white p-7 shadow-[0_16px_50px_rgba(43,33,24,.06)] sm:p-12">
            <h2 className="text-4xl font-semibold tracking-[-0.045em]">Welcome Back</h2>
            <p className="text-brand-brown/60 mt-3 text-base">
              Sign in to access the administration console.
            </p>
            <AdminLoginForm />
          </div>
          <p className="text-brand-brown/40 mt-9 text-center text-[11px] font-semibold tracking-[0.18em] uppercase">
            © 2026 Penetralia Hub. Architectural Integrity.
          </p>
        </div>
      </section>
    </main>
  );
}
