import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Champions" };

export default function Page() {
  return <SectionPlaceholder id="champions" />;
}
