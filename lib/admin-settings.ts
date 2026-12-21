import "server-only";
import { createClient } from "@/lib/supabase/server";
export interface PlatformSettings {
  business_name: string;
  support_email: string;
  phone: string;
  address: string;
  timezone: string;
  minimum_booking_hours: number;
  turnover_buffer_minutes: number;
  booking_lead_hours: number;
  maximum_advance_days: number;
  operating_days: string[];
  operating_opens_at: string;
  operating_closes_at: string;
  grace_period_minutes: number;
  overtime_rate: number;
  cancellation_policy: string;
  statement_descriptor: string;
  tax_rate: number;
  bank_name: string;
  bank_account_name: string;
  bank_account_number: string;
  bank_transfer_instructions: string;
  preferences: Record<string, boolean>;
}
export async function getPlatformSettings(): Promise<PlatformSettings> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", true)
    .single();
  if (error) throw new Error(`Unable to load settings: ${error.message}`);
  return {
    ...data,
    tax_rate: Number(data.tax_rate),
    overtime_rate: Number(data.overtime_rate),
    operating_opens_at: String(data.operating_opens_at).slice(0, 5),
    operating_closes_at: String(data.operating_closes_at).slice(0, 5),
  } as PlatformSettings;
}
