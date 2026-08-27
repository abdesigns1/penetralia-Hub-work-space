"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function saveSettings(formData: FormData) {
  const section = String(formData.get("section"));
  const supabase = await createClient();
  let values: Record<string, unknown>;
  if (section === "business")
    values = {
      business_name: String(formData.get("business_name") ?? "").trim(),
      support_email: String(formData.get("support_email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      timezone: "Africa/Lagos",
    };
  else if (section === "booking")
    values = {
      minimum_booking_hours: Number(formData.get("minimum_booking_hours")),
      turnover_buffer_minutes: Number(formData.get("turnover_buffer_minutes")),
      booking_lead_hours: Number(formData.get("booking_lead_hours")),
      maximum_advance_days: Number(formData.get("maximum_advance_days")),
      cancellation_policy: String(formData.get("cancellation_policy") ?? "").trim(),
    };
  else if (section === "payments")
    values = {
      statement_descriptor: String(formData.get("statement_descriptor") ?? "").trim(),
      tax_rate: Number(formData.get("tax_rate")),
    };
  else if (section === "notifications") {
    const { data } = await supabase
      .from("platform_settings")
      .select("preferences")
      .eq("id", true)
      .single();
    values = {
      preferences: {
        ...((data?.preferences as Record<string, boolean>) ?? {}),
        notify_new_booking: formData.get("notify_new_booking") === "on",
        notify_payment_verified: formData.get("notify_payment_verified") === "on",
        notify_booking_approved: formData.get("notify_booking_approved") === "on",
        notify_booking_cancelled: formData.get("notify_booking_cancelled") === "on",
        daily_summary: formData.get("daily_summary") === "on",
      },
    };
  } else return;
  const { error } = await supabase.from("platform_settings").update(values).eq("id", true);
  if (error) throw new Error(`Unable to save settings: ${error.message}`);
  revalidatePath("/admin/settings");
}
