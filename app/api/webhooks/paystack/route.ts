import { createHmac, timingSafeEqual } from "node:crypto";

import { getPaystackSecret, reconcileSuccessfulPayment } from "@/lib/paystack";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const expected = createHmac("sha512", getPaystackSecret()).update(body).digest("hex");
  const valid =
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid) return Response.json({ error: "Invalid signature." }, { status: 401 });

  const event = JSON.parse(body);
  if (event.event === "charge.success") await reconcileSuccessfulPayment(event.data);
  return Response.json({ received: true });
}
