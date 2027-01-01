import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getChampionOptions } from "@/features/roster/queries";
import { AddVideo } from "@/features/videos/add-video-dialog";
import { DefenderVideos } from "@/features/videos/defender-videos";
import { getFightVideos } from "@/features/videos/queries";

export const metadata: Metadata = { title: "Fight videos" };
export const dynamic = "force-dynamic";

export default async function Page({
  params,
  searchParams,
}: PageProps<"/[alliance]/videos/[champion]">) {
  const { champion } = await params;
  const { node } = await searchParams;
  const initialNode = Number(Array.isArray(node) ? node[0] : node);
  const defenderId = Number(champion);
  if (!Number.isInteger(defenderId)) notFound();
  const [all, champions] = await Promise.all([getFightVideos(), getChampionOptions()]);
  const videos = all.filter((video) => video.defender.id === defenderId);
  const defender = videos[0]?.defender;
  if (!defender) notFound();
  return (
    <div className="page-container">
      <PageTitle>Fight videos</PageTitle>
      <DefenderVideos
        defender={defender}
        videos={videos}
        champions={champions}
        initialNode={Number.isInteger(initialNode) ? initialNode : null}
        addButton={<AddVideo champions={champions} prefill={{ defenderId }} />}
      />
    </div>
  );
}
