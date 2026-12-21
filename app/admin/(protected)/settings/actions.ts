"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface SettingsActionState {
  ok: boolean | null;
  message: string;
  section: string | null;
}

export async function saveSettings(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  await requireAdmin();

  const section = String(formData.get("section"));
  try {
    return await persistSettings(section, formData);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return { ok: false, message: `Unable to save settings: ${message}`, section };
  }
}

async function persistSettings(section: string, formData: FormData): Promise<SettingsActionState> {
  const supabase = createAdminClient();
  let values: Record<string, unknown>;

  if (section === "business") {
    values = {
      business_name: String(formData.get("business_name") ?? "").trim(),
      support_email: String(formData.get("support_email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      timezone: "Africa/Lagos",
    };
  } else if (section === "booking") {
    const operatingDays = formData
      .getAll("operating_days")
      .map(String)
      .filter((day): day is (typeof weekdays)[number] =>
        weekdays.includes(day as (typeof weekdays)[number]),
      );
    const opensAt = String(formData.get("operating_opens_at") ?? "");
    const closesAt = String(formData.get("operating_closes_at") ?? "");
    const gracePeriod = Number(formData.get("grace_period_minutes"));
    const overtimeRate = Number(formData.get("overtime_rate"));

    if (!operatingDays.length) {
      return { ok: false, message: "Select at least one operating day.", section };
    }
    if (!/^\d{2}:\d{2}$/.test(opensAt) || !/^\d{2}:\d{2}$/.test(closesAt) || closesAt <= opensAt) {
      return { ok: false, message: "Closing time must be later than opening time.", section };
    }
    if (!Number.isInteger(gracePeriod) || gracePeriod < 0 || gracePeriod > 1440) {
      return { ok: false, message: "Enter a valid grace period in minutes.", section };
    }
    if (!Number.isFinite(overtimeRate) || overtimeRate < 0) {
      return { ok: false, message: "Enter a valid overtime rate.", section };
    }

    values = {
      minimum_booking_hours: Number(formData.get("minimum_booking_hours")),
      turnover_buffer_minutes: Number(formData.get("turnover_buffer_minutes")),
      booking_lead_hours: Number(formData.get("booking_lead_hours")),
      maximum_advance_days: Number(formData.get("maximum_advance_days")),
      operating_days: operatingDays,
      operating_opens_at: opensAt,
      operating_closes_at: closesAt,
      grace_period_minutes: gracePeriod,
      overtime_rate: overtimeRate,
      cancellation_policy: String(formData.get("cancellation_policy") ?? "").trim(),
    };
  } else if (section === "payments") {
    const bankName = String(formData.get("bank_name") ?? "").trim();
    const accountName = String(formData.get("bank_account_name") ?? "").trim();
    const accountNumber = String(formData.get("bank_account_number") ?? "").trim();
    const instructions = String(formData.get("bank_transfer_instructions") ?? "").trim();
    const taxRate = Number(formData.get("tax_rate"));

    if (!bankName || !accountName || !accountNumber || !instructions) {
      return {
        ok: false,
        message: "Complete all bank-transfer fields before saving.",
        section,
      };
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      return { ok: false, message: "Enter a tax rate between 0 and 100.", section };
    }

    values = {
      bank_name: bankName,
      bank_account_name: accountName,
      bank_account_number: accountNumber,
      bank_transfer_instructions: instructions,
      tax_rate: taxRate,
    };
  } else if (section === "notifications") {
    const { data, error } = await supabase
      .from("platform_settings")
      .select("preferences")
      .eq("id", true)
      .single();

    if (error) {
      return { ok: false, message: `Unable to load settings: ${error.message}`, section };
    }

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
  } else {
    return { ok: false, message: "Select a valid settings section.", section };
  }

  const { data, error } = await supabase
    .from("platform_settings")
    .update(values)
    .eq("id", true)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: `Unable to save settings: ${error.message}`, section };
  if (!data) return { ok: false, message: "The settings record could not be found.", section };

  if (section === "booking") {
    const operatingDays = values.operating_days as string[];
    const opensAt = values.operating_opens_at as string;
    const closesAt = values.operating_closes_at as string;
    const availability = Object.fromEntries(
      weekdays.map((day) => [
        day,
        {
          enabled: operatingDays.includes(day),
          opensAt,
          closesAt,
        },
      ]),
    );
    const { error: availabilityError } = await supabase
      .from("spaces")
      .update({ availability })
      .not("id", "is", null);
    if (availabilityError) {
      return {
        ok: false,
        message: `Settings saved, but space availability could not be updated: ${availabilityError.message}`,
        section,
      };
    }
  }

  revalidatePath("/admin/settings");
  revalidatePath("/spaces");
  return { ok: true, message: "Settings saved successfully.", section };
}
