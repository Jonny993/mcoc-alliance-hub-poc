import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "War plan" };

export default function Page() {
  return <SectionPlaceholder id="war" />;
}
