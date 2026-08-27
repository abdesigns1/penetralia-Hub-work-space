import { reconcileSuccessfulPayment, verifyPaystackTransaction } from "@/lib/paystack";

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference");
  if (!reference)
    return Response.json({ error: "Payment reference is required." }, { status: 400 });
  try {
    const verification = await verifyPaystackTransaction(reference);
    const result = await reconcileSuccessfulPayment(verification);
    return Response.json({ status: verification.status, confirmed: result.success, reference });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Verification failed." },
      { status: 400 },
    );
  }
}
