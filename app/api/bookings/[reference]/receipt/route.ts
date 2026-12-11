import { NextResponse } from "next/server";

import { notifyPaymentReceiptUploaded } from "@/lib/email/notifications";
import { createAdminClient } from "@/lib/supabase/admin";

const RECEIPT_BUCKET = "payment-receipts";
const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
]);

interface PaymentRow {
  id: string;
  status: string;
  receipt_path: string | null;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  const decodedReference = decodeURIComponent(reference);
  const formData = await request.formData().catch(() => null);
  const receipt = formData?.get("receipt");

  if (!(receipt instanceof File)) {
    return NextResponse.json({ error: "Select a payment receipt to upload." }, { status: 400 });
  }
  if (receipt.size === 0 || receipt.size > MAX_RECEIPT_BYTES) {
    return NextResponse.json({ error: "The receipt must be smaller than 4 MB." }, { status: 400 });
  }

  const extension = allowedTypes.get(receipt.type);
  if (!extension) {
    return NextResponse.json(
      { error: "Upload a JPG, PNG, WebP, or PDF receipt." },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await receipt.arrayBuffer());
  if (!matchesFileSignature(bytes, receipt.type)) {
    return NextResponse.json(
      { error: "The selected file does not appear to be a valid receipt document." },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();
  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("id,booking_reference,status,payment_method,payments(id,status,receipt_path)")
    .eq("booking_reference", decodedReference)
    .maybeSingle();

  if (bookingError) {
    return NextResponse.json({ error: "Unable to verify this booking." }, { status: 500 });
  }
  if (
    !booking ||
    booking.payment_method !== "bank_transfer" ||
    booking.status !== "pending_confirmation"
  ) {
    return NextResponse.json(
      { error: "This booking is not awaiting a bank-transfer receipt." },
      { status: 409 },
    );
  }

  const payment = (booking.payments as unknown as PaymentRow[] | null)?.[0];
  if (!payment || payment.status !== "pending") {
    return NextResponse.json(
      { error: "The pending payment record was not found." },
      { status: 409 },
    );
  }

  const receiptPath = `${booking.id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .upload(receiptPath, bytes, { contentType: receipt.type, upsert: false });

  if (uploadError) {
    return NextResponse.json(
      { error: `Unable to upload the receipt: ${uploadError.message}` },
      { status: 500 },
    );
  }

  const uploadedAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("payments")
    .update({
      receipt_path: receiptPath,
      receipt_original_name: receipt.name.slice(0, 180),
      receipt_uploaded_at: uploadedAt,
    })
    .eq("id", payment.id)
    .eq("status", "pending");

  if (updateError) {
    await supabase.storage.from(RECEIPT_BUCKET).remove([receiptPath]);
    return NextResponse.json(
      { error: `Unable to attach the receipt to this booking: ${updateError.message}` },
      { status: 500 },
    );
  }

  if (payment.receipt_path && payment.receipt_path !== receiptPath) {
    await supabase.storage.from(RECEIPT_BUCKET).remove([payment.receipt_path]);
  }

  await notifyPaymentReceiptUploaded(booking.id);

  return NextResponse.json({ ok: true, uploadedAt });
}

function matchesFileSignature(bytes: Uint8Array, type: string) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (value, index) => bytes[index] === value,
    );
  }
  if (type === "application/pdf") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "%PDF";
  }
  if (type === "image/webp") {
    return (
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }
  return false;
}
