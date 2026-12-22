import type { Metadata } from "next";

import { requirePlanner } from "@/features/auth/guard";
import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Alliance stats" };

export default async function Page({ params }: PageProps<"/[alliance]/stats">) {
  await requirePlanner((await params).alliance);
  return <SectionPlaceholder id="stats" />;
}
