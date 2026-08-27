import type { Metadata } from "next";
import { connection } from "next/server";

import { AvailabilityPage } from "@/components/admin/availability/availability-page";
import { getAdminSpaces } from "@/lib/spaces";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Availability | Penetralia Hub Admin" };

export default async function AdminAvailabilityPage() {
  await connection();
  const [spaces, supabase] = await Promise.all([getAdminSpaces(), createClient()]);
  const [{ data: bookings, error: bookingError }, { data: blocks, error: blockError }] =
    await Promise.all([
      supabase
        .from("bookings")
        .select("id,booking_reference,space_id,customer_name,starts_at,ends_at,status")
        .in("status", ["pending_payment", "pending_confirmation", "confirmed"])
        .order("starts_at"),
      supabase
        .from("space_blocks")
        .select("id,space_id,starts_at,ends_at,reason")
        .order("starts_at"),
    ]);
  if (bookingError || blockError) throw new Error(bookingError?.message ?? blockError?.message);
  return <AvailabilityPage spaces={spaces} bookings={bookings ?? []} blocks={blocks ?? []} />;
}
