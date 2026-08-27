import type { Metadata } from "next";

import { SettingsPage } from "@/components/admin/settings/settings-page";
import { getPlatformSettings } from "@/lib/admin-settings";

export const metadata: Metadata = { title: "Settings | Penetralia Hub Admin" };

export default async function AdminSettingsPage() {
  return <SettingsPage settings={await getPlatformSettings()} />;
}
