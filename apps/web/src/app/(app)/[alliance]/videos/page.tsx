import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";

import { getAccess } from "@/features/auth/access";
import { getChampionOptions } from "@/features/roster/queries";
import { AddVideo } from "@/features/videos/add-video-dialog";
import { getFightVideos } from "@/features/videos/queries";
import { VideosList } from "@/features/videos/videos-list";

export const metadata: Metadata = { title: "Fight videos" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const [videos, champions, access] = await Promise.all([
    getFightVideos(),
    getChampionOptions(),
    getAccess(),
  ]);
  return (
    <div className="page-container">
      <PageTitle actions={access ? <AddVideo champions={champions} /> : undefined}>
        Fight videos
      </PageTitle>
      <VideosList videos={videos} slug={access?.slug} />
    </div>
  );
}
