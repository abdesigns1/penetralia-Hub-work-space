"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function createSpaceBlock(formData: FormData) {
  const supabase = await createClient();
  const space = String(formData.get("space_id") || "");
  const starts = String(formData.get("starts_at") || "");
  const ends = String(formData.get("ends_at") || "");
  const reason = String(formData.get("reason") || "Unavailable").trim();
  if (!starts || !ends) return;
  const { error } = await supabase.from("space_blocks").insert({
    space_id: space || null,
    starts_at: new Date(starts).toISOString(),
    ends_at: new Date(ends).toISOString(),
    reason,
  });
  if (error) throw new Error(`Unable to block availability: ${error.message}`);
  revalidatePath("/admin/availability");
}
export async function removeSpaceBlock(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("space_blocks")
    .delete()
    .eq("id", String(formData.get("id")));
  if (error) throw new Error(`Unable to remove block: ${error.message}`);
  revalidatePath("/admin/availability");
}
