import type { Metadata } from "next";
import { connection } from "next/server";

import { PaymentsPage } from "@/components/admin/payments/payments-page";
import { getAdminPaymentBookings } from "@/lib/admin-bookings";

export const metadata: Metadata = { title: "Payments | Penetralia Hub Admin" };

export default async function AdminPaymentsPage() {
  await connection();
  return <PaymentsPage bookings={await getAdminPaymentBookings()} />;
}
