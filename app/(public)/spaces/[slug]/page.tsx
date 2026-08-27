import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SpaceDetailsPage } from "@/components/spaces/space-details-page";
import { getPublishedSpace } from "@/lib/spaces";

export async function generateMetadata({ params }: PageProps<"/spaces/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const space = await getPublishedSpace(slug);

  if (!space) return {};

  return {
    title: `${space.name} — Penetralia Hub`,
    description: space.summary,
  };
}

export default async function Page({ params }: PageProps<"/spaces/[slug]">) {
  const { slug } = await params;
  const space = await getPublishedSpace(slug);

  if (!space) notFound();

  return <SpaceDetailsPage space={space} />;
}
