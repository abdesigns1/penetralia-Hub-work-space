import { NextResponse } from "next/server";

import { reconcileSuccessfulPayment, verifyPaystackTransaction } from "@/lib/paystack";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference") ?? url.searchParams.get("trxref");
  if (!reference) return NextResponse.redirect(new URL("/spaces?payment=missing-reference", url));
  try {
    const verification = await verifyPaystackTransaction(reference);
    const result = await reconcileSuccessfulPayment(verification);
    if (!result.success)
      return NextResponse.redirect(new URL(`/spaces?payment=${verification.status}`, url));
    return NextResponse.redirect(new URL(`/booking/${encodeURIComponent(reference)}/success`, url));
  } catch {
    return NextResponse.redirect(new URL(`/spaces?payment=verification-failed`, url));
  }
}
