import type { Metadata } from "next";
import { connection } from "next/server";

import { BookingsList } from "@/components/admin/bookings/bookings-list";
import { getAdminBookings } from "@/lib/admin-bookings";

export const metadata: Metadata = {
  title: "Bookings | Penetralia Hub Admin",
};

export default async function AdminBookingsPage() {
  await connection();
  return <BookingsList bookings={await getAdminBookings()} />;
}
