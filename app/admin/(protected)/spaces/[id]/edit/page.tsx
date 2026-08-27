import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewSpaceForm } from "@/components/admin/space-form/new-space-form";
import { getAdminSpace } from "@/lib/spaces";

export const metadata: Metadata = {
  title: "Edit Space | Penetralia Hub Admin",
};

export default async function EditAdminSpacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getAdminSpace(id);

  if (!space) notFound();

  return <NewSpaceForm initialSpace={space} />;
}
