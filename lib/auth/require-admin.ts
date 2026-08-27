import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export interface AdminProfile {
  id: string;
  fullName: string;
  role: "admin" | "owner";
  email: string;
}

export async function getAdminProfile(): Promise<AdminProfile | null> {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) return null;

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("id, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) return null;
  if (profile.role !== "admin" && profile.role !== "owner") return null;

  return {
    id: profile.id,
    fullName: profile.full_name,
    role: profile.role,
    email: typeof claimsData.claims.email === "string" ? claimsData.claims.email : "",
  };
}

export async function requireAdmin() {
  const profile = await getAdminProfile();

  if (!profile) redirect("/admin/login");

  return profile;
}
