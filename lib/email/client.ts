import "server-only";

import { Resend } from "resend";

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  tag: string;
}

let resendClient: Resend | null = null;

export async function sendEmail({ to, subject, html, replyTo, tag }: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[email:${tag}] Skipped because RESEND_API_KEY is not configured.`);
    return { sent: false as const };
  }

  resendClient ??= new Resend(apiKey);
  const { data, error } = await resendClient.emails.send({
    from: process.env.EMAIL_FROM ?? "The Penetralia Hub <onboarding@resend.dev>",
    to,
    subject,
    html,
    replyTo: process.env.EMAIL_REPLY_TO ?? replyTo,
  });

  if (error) {
    console.error(`[email:${tag}] Resend rejected the email: ${error.message}`);
    return { sent: false as const };
  }

  return { sent: true as const, id: data?.id };
}
