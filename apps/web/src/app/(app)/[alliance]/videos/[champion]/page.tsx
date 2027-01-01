import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getChampionOptions } from "@/features/roster/queries";
import { AddVideo } from "@/features/videos/add-video-dialog";
import { DefenderVideos } from "@/features/videos/defender-videos";
import { getCurrentSeasonNumber, getFightVideos } from "@/features/videos/queries";

export const metadata: Metadata = { title: "Fight videos" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: PageProps<"/[alliance]/videos/[champion]">) {
  const { champion } = await params;
  const defenderId = Number(champion);
  if (!Number.isInteger(defenderId)) notFound();
  const [all, champions, season] = await Promise.all([
    getFightVideos(),
    getChampionOptions(),
    getCurrentSeasonNumber(),
  ]);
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
        addButton={
          <AddVideo champions={champions} defaultSeason={season} prefill={{ defenderId }} />
        }
      />
    </div>
  );
}
