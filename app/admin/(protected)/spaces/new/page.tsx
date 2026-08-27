import type { Metadata } from "next";

import { NewSpaceForm } from "@/components/admin/space-form/new-space-form";

export const metadata: Metadata = {
  title: "Add New Space | Penetralia Hub Admin",
};

export default function NewAdminSpacePage() {
  return <NewSpaceForm />;
}
