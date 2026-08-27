import { notFound } from "next/navigation";

import { SpaceManagementPage } from "@/components/admin/spaces/space-management-page";
import { getAdminSpace } from "@/lib/spaces";

export default async function AdminSpaceDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const space = await getAdminSpace(id);
  if (!space) notFound();
  return <SpaceManagementPage space={space} />;
}
