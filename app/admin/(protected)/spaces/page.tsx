import type { Metadata } from "next";

import { SpacesPage } from "@/components/admin/spaces/spaces-page";
import { getAdminSpaces } from "@/lib/spaces";

export const metadata: Metadata = { title: "Spaces | Penetralia Hub Admin" };

export default async function AdminSpacesPage() {
  const spaces = await getAdminSpaces();
  return <SpacesPage spaces={spaces} />;
}
