import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Counters" };

export default function Page() {
  return <SectionPlaceholder id="counters" />;
}
