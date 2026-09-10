import type { Metadata } from "next";

import { HomePage } from "@/components/home/home-page";
import { getPublishedSpaces } from "@/lib/spaces";

export const metadata: Metadata = {
  title: "Penetralia Hub — Spaces Made for Ideas to Happen",
  description:
    "Book premium workspaces, podcast studios, training rooms, meeting rooms, and event spaces in Abuja.",
};

export default async function Page() {
  const spaces = await getPublishedSpaces();
  return <HomePage spaces={spaces} />;
}
