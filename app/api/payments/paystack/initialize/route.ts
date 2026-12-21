import { z } from "zod";

import { createBookingHold } from "@/lib/bookings/create-hold";
import { getPaystackSecret } from "@/lib/paystack";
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
    const booking = await createBookingHold({ ...parsed.data, paymentMethod: "paystack" });
    bookingId = booking.id;
    const origin = new URL(request.url).origin;
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getPaystackSecret()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: booking.customer_email,
        amount: String(Math.round(Number(booking.amount) * 100)),
        currency: booking.currency,
        reference: booking.booking_reference,
        callback_url: `${origin.replace(/\/$/, "")}/checkout/return`,
        metadata: JSON.stringify({
          booking_id: booking.id,
          booking_reference: booking.booking_reference,
        }),
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.status)
      throw new Error(result.message || "Paystack initialization failed.");

    const supabase = createAdminClient();
    const { error } = await supabase.from("payments").insert({
      booking_id: booking.id,
      provider: "paystack",
      provider_reference: result.data.reference,
      amount: booking.amount,
      currency: booking.currency,
      status: "pending",
      gateway_response: { access_code: result.data.access_code },
    });
    if (error) throw new Error(error.message);
    return Response.json({
      authorizationUrl: result.data.authorization_url,
      reference: result.data.reference,
    });
  } catch (error) {
    if (bookingId) {
      await createAdminClient().from("bookings").update({ status: "expired" }).eq("id", bookingId);
    }
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to initialize payment." },
      { status: 409 },
    );
  }
}
