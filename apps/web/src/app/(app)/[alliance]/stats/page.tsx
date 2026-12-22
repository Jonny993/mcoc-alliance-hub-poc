import type { Metadata } from "next";

import { SectionPlaceholder } from "@/features/shell/section-placeholder";

export const metadata: Metadata = { title: "Alliance stats" };

export default function Page() {
  return <SectionPlaceholder id="stats" />;
}
