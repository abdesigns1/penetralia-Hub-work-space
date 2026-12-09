import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export interface BankTransferDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  instructions: string;
}

export async function getBankTransferDetails(): Promise<BankTransferDetails> {
  const { data, error } = await createAdminClient()
    .from("platform_settings")
    .select("bank_name,bank_account_name,bank_account_number,bank_transfer_instructions")
    .eq("id", true)
    .single();

  if (error) throw new Error(`Unable to load bank transfer details: ${error.message}`);

  return {
    bankName: data.bank_name.trim(),
    accountName: data.bank_account_name.trim(),
    accountNumber: data.bank_account_number.trim(),
    instructions: data.bank_transfer_instructions.trim(),
  };
}

export function bankTransferIsConfigured(details: BankTransferDetails) {
  return Boolean(details.bankName && details.accountName && details.accountNumber);
}
