import { z } from "zod";

import { bankTransferIsConfigured, getBankTransferDetails } from "@/lib/bank-transfer";
import { createBookingHold } from "@/lib/bookings/create-hold";
import { notifyBankTransferBookingCreated } from "@/lib/email/notifications";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  spaceSlug: z.string().min(1),
  date: z.string().date(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  durationHours: z.number().positive(),
  partySize: z.number().int().positive(),
  pricingPeriod: z.enum([
    "hourly",
    "daily",
    "half_day",
    "full_day",
    "weekend",
    "weekly",
    "monthly",
    "annually",
  ]),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().email(),
  phone: z.string().trim().min(7).max(40),
  company: z.string().max(160).optional(),
  purpose: z.string().max(300).optional(),
  notes: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });

  let bookingId: string | null = null;
  try {
    const bankDetails = await getBankTransferDetails();
    if (!bankTransferIsConfigured(bankDetails)) {
      throw new Error("Bank transfer is temporarily unavailable. Please choose cash payment.");
    }

    const booking = await createBookingHold({
      ...parsed.data,
      paymentMethod: "bank_transfer",
    });
    bookingId = booking.id;

    const { error } = await createAdminClient()
      .from("payments")
      .insert({
        booking_id: booking.id,
        provider: "bank_transfer",
        provider_reference: `BANK-${booking.booking_reference}`,
        amount: booking.amount,
        currency: booking.currency,
        status: "pending",
        payment_method: "bank_transfer",
      });
    if (error) throw new Error(error.message);

    await notifyBankTransferBookingCreated(booking.id);

    return Response.json({
      reference: booking.booking_reference,
      paymentUrl: `/booking/${encodeURIComponent(booking.booking_reference)}/payment`,
    });
  } catch (error) {
    if (bookingId) await createAdminClient().from("bookings").delete().eq("id", bookingId);
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to create bank transfer booking." },
      { status: 409 },
    );
  }
}
