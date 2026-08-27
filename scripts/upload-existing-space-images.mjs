import { readFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !secret) throw new Error("Missing Supabase URL or server secret.");

const supabase = createClient(url, secret, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: media, error: readError } = await supabase
  .from("space_media")
  .select("id, url, position, spaces!inner(slug)")
  .eq("media_type", "image");

if (readError) throw readError;

let uploaded = 0;
for (const item of media) {
  if (!item.url.startsWith("/images/")) continue;

  const extension = extname(item.url).toLowerCase();
  const path = `${item.spaces.slug}/${item.position}-${basename(item.url)}`;
  const file = await readFile(join(process.cwd(), "public", item.url));
  const contentType =
    extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
  const { error: uploadError } = await supabase.storage.from("space-images").upload(path, file, {
    contentType,
    cacheControl: "31536000",
    upsert: true,
  });
  if (uploadError) throw uploadError;

  const publicUrl = supabase.storage.from("space-images").getPublicUrl(path).data.publicUrl;
  const { error: updateError } = await supabase
    .from("space_media")
    .update({ url: publicUrl })
    .eq("id", item.id);
  if (updateError) throw updateError;
  uploaded += 1;
}

console.log(`Uploaded and rewired ${uploaded} existing space images.`);
