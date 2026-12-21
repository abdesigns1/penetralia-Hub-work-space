import "server-only";

export interface BookingEmailDetails {
  reference: string;
  customerName: string;
  spaceName: string;
  location: string;
  startsAt: string;
  endsAt: string;
  subtotalAmount: number;
  taxRate: number;
  taxAmount: number;
  amount: number;
  currency: string;
  paymentMethod: "cash" | "paystack" | "bank_transfer";
  pricingPeriod?: string;
  partySize: number;
}

export interface BankDetailsForEmail {
  bankName: string;
  accountName: string;
  accountNumber: string;
  instructions: string;
}

export function cashBookingReceivedEmail(booking: BookingEmailDetails) {
  return emailDocument({
    preheader: `We received your booking request for ${booking.spaceName}.`,
    eyebrow: "Booking received",
    title: `Thank you, ${escapeHtml(firstName(booking.customerName))}.`,
    body: `
      <p>Your booking request has been reserved while we await your cash payment. An administrator will confirm it after payment is received.</p>
      ${bookingSummary(booking)}
      ${notice("Please quote your booking reference when making payment or contacting our team.")}
    `,
  });
}

export function bankTransferBookingReceivedEmail(
  booking: BookingEmailDetails,
  bank: BankDetailsForEmail,
) {
  return emailDocument({
    preheader: `Transfer details for booking ${booking.reference}.`,
    eyebrow: "Booking received",
    title: `Complete your transfer, ${escapeHtml(firstName(booking.customerName))}.`,
    body: `
      <p>Your selected time has been reserved and is awaiting payment confirmation. Transfer the exact amount using your booking reference as the narration.</p>
      ${bookingSummary(booking)}
      ${factTable([
        ["Bank", bank.bankName],
        ["Account name", bank.accountName],
        ["Account number", bank.accountNumber],
        ["Transfer narration", booking.reference],
      ])}
      ${notice(bank.instructions || "Keep your transfer receipt and bring it with your booking slip as proof of payment.")}
    `,
  });
}

export function bookingConfirmedEmail(booking: BookingEmailDetails) {
  const paymentLabel =
    booking.paymentMethod === "cash"
      ? "Cash payment"
      : booking.paymentMethod === "bank_transfer"
        ? "Bank transfer"
        : "Paystack payment";
  return emailDocument({
    preheader: `Your booking for ${booking.spaceName} is confirmed.`,
    eyebrow: "Booking confirmed",
    title: "Your space is ready.",
    body: `
      <p>We have received your payment and confirmed your reservation. Please keep this email and present your booking reference when you arrive.</p>
      ${bookingSummary(booking)}
      ${factTable([
        ["Payment", paymentLabel],
        ["Payment status", "Paid"],
      ])}
    `,
  });
}

export function bookingCancelledEmail(booking: BookingEmailDetails) {
  return emailDocument({
    preheader: `Booking ${booking.reference} has been cancelled.`,
    eyebrow: "Booking cancelled",
    title: "Your reservation has been cancelled.",
    body: `
      <p>Your reservation for ${escapeHtml(booking.spaceName)} is no longer active. If a payment was made, refund eligibility will be handled according to our cancellation policy.</p>
      ${bookingSummary(booking)}
      ${notice("Reply to this email if you need help with rescheduling or a refund request.")}
    `,
  });
}

export function bookingCompletedEmail(booking: BookingEmailDetails) {
  return emailDocument({
    preheader: `Thank you for visiting The Penetralia Hub.`,
    eyebrow: "Visit completed",
    title: "Thank you for choosing us.",
    body: `
      <p>You have been checked out of ${escapeHtml(booking.spaceName)}. We hope the space helped you do your best work and we look forward to welcoming you again.</p>
      ${factTable([
        ["Booking reference", booking.reference],
        ["Space", booking.spaceName],
      ])}
    `,
  });
}

export function adminBookingEmail(
  booking: BookingEmailDetails,
  options: { paymentStatus: "Pending cash payment" | "Pending bank transfer" | "Paid" },
) {
  return emailDocument({
    preheader: `New booking ${booking.reference} for ${booking.spaceName}.`,
    eyebrow: "New booking",
    title: `${escapeHtml(booking.spaceName)} has been booked.`,
    body: `
      <p>A new customer booking has been recorded and is ready for review in the administration dashboard.</p>
      ${bookingSummary(booking)}
      ${factTable([["Payment status", options.paymentStatus]])}
    `,
  });
}

export function paymentReceiptUploadedEmail(booking: BookingEmailDetails, adminBookingUrl: string) {
  return emailDocument({
    preheader: `A receipt was uploaded for booking ${booking.reference}.`,
    eyebrow: "Receipt awaiting review",
    title: "A payment receipt is ready to verify.",
    body: `
      <p>${escapeHtml(booking.customerName)} uploaded a bank-transfer receipt. Review the receipt and confirm that the payment reached the company account before marking the booking as paid.</p>
      ${bookingSummary(booking)}
      <p style="margin:24px 0 0"><a href="${escapeHtml(adminBookingUrl)}" style="display:inline-block;padding:13px 18px;border-radius:9px;background:#f8c515;color:#171512;text-decoration:none;font-weight:700">Review payment receipt</a></p>
    `,
  });
}

function bookingSummary(booking: BookingEmailDetails) {
  return factTable([
    ["Booking reference", booking.reference],
    ["Space", booking.spaceName],
    ["Location", booking.location],
    ["Starts", formatDateTime(booking.startsAt)],
    ["Ends", formatDateTime(booking.endsAt)],
    ["Guests", String(booking.partySize)],
    ["Pricing", formatPricingPeriod(booking.pricingPeriod)],
    ["Space booking", formatMoney(booking.subtotalAmount, booking.currency)],
    [
      `VAT (${formatPercentage(booking.taxRate)})`,
      formatMoney(booking.taxAmount, booking.currency),
    ],
    ["Total", formatMoney(booking.amount, booking.currency)],
  ]);
}

function factTable(rows: Array<[string, string]>) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border:1px solid #e7e1d9;border-radius:12px;border-collapse:separate;overflow:hidden">
    ${rows
      .map(
        ([label, value]) => `<tr>
          <td style="padding:12px 16px;border-bottom:1px solid #eee9e2;color:#766f67;font-size:12px">${escapeHtml(label)}</td>
          <td align="right" style="padding:12px 16px;border-bottom:1px solid #eee9e2;color:#171512;font-size:13px;font-weight:600">${escapeHtml(value)}</td>
        </tr>`,
      )
      .join("")}
  </table>`;
}

function notice(message: string) {
  return `<p style="margin:24px 0 0;padding:14px 16px;border-left:3px solid #f8c515;background:#fff9df;color:#5e5549;font-size:13px;line-height:1.6">${escapeHtml(message)}</p>`;
}

function emailDocument({
  preheader,
  eyebrow,
  title,
  body,
}: {
  preheader: string;
  eyebrow: string;
  title: string;
  body: string;
}) {
  return `<!doctype html>
  <html lang="en">
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;background:#f7f4ef;font-family:Arial,Helvetica,sans-serif;color:#171512">
      <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding:36px 16px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border:1px solid #e8e2da;border-radius:18px;overflow:hidden">
            <tr><td style="padding:24px 32px;background:#2d1308;color:#f8c515;font-size:16px;font-weight:700">THE PENETRALIA HUB</td></tr>
            <tr><td style="padding:36px 32px">
              <p style="margin:0 0 12px;color:#927100;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase">${escapeHtml(eyebrow)}</p>
              <h1 style="margin:0 0 18px;font-size:30px;line-height:1.15;letter-spacing:-1px">${title}</h1>
              <div style="color:#655e56;font-size:15px;line-height:1.7">${body}</div>
            </td></tr>
            <tr><td style="padding:22px 32px;border-top:1px solid #eee9e2;color:#8a8279;font-size:11px;line-height:1.6">Curated environments designed to elevate your focus, facilitate collaboration, and inspire your best work.</td></tr>
          </table>
        </td></tr>
      </table>
    </body>
  </html>`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPricingPeriod(value?: string) {
  if (!value) return "Standard rate";
  return value.replaceAll("_", " ").replace(/^./, (character) => character.toUpperCase());
}

function formatPercentage(value: number) {
  return `${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value)}%`;
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "there";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    };
    return entities[character];
  });
}
