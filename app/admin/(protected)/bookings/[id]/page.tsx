import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BookingDetails } from "@/components/admin/bookings/booking-details";
import { getAdminBooking } from "@/lib/admin-bookings";

export const metadata: Metadata = {
  title: "Booking Details | Penetralia Hub Admin",
};

export default async function AdminBookingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = await getAdminBooking(decodeURIComponent(id));

  if (!booking) notFound();

  return <BookingDetails booking={booking} />;
}
