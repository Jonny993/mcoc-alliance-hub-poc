import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Members & invites" };

export default function Page() {
  return <SectionPlaceholder id="members" />;
}
