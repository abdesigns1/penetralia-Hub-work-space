import { z } from "zod";
import { createBookingHold } from "@/lib/bookings/create-hold";
import { notifyCashBookingCreated } from "@/lib/email/notifications";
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
    const booking = await createBookingHold({ ...parsed.data, paymentMethod: "cash" });
    bookingId = booking.id;
    const { error } = await createAdminClient()
      .from("payments")
      .insert({
        booking_id: booking.id,
        provider: "cash",
        provider_reference: `CASH-${booking.booking_reference}`,
        amount: booking.amount,
        currency: booking.currency,
        status: "pending",
        payment_method: "cash",
      });
    if (error) throw new Error(error.message);
    await notifyCashBookingCreated(booking.id);
    return Response.json({
      reference: booking.booking_reference,
      slipUrl: `/booking/${encodeURIComponent(booking.booking_reference)}/success`,
    });
  } catch (error) {
    if (bookingId) await createAdminClient().from("bookings").delete().eq("id", bookingId);
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to create cash booking." },
      { status: 409 },
    );
  }
}
