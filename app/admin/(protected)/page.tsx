import type { Metadata } from "next";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getAdminBookings } from "@/lib/admin-bookings";
import { getAdminSpaces } from "@/lib/spaces";

export const metadata: Metadata = { title: "Dashboard — Penetralia Hub Admin" };

export default async function AdminDashboardPage() {
  const [bookings, spaces] = await Promise.all([getAdminBookings(), getAdminSpaces()]);
  return (
    <AdminDashboard
      bookings={bookings}
      activeSpaces={spaces.filter((space) => space.status === "published").length}
    />
  );
}
