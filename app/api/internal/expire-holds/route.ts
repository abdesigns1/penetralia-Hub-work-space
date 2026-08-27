import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.INTERNAL_CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bookings")
    .update({ status: "expired" })
    .eq("status", "pending_payment")
    .lt("hold_expires_at", new Date().toISOString())
    .select("id");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ expired: data.length });
}
