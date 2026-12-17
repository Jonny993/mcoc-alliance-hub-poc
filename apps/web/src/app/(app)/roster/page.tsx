import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Roster" };

export default function Page() {
  return <SectionPlaceholder id="roster" />;
}
