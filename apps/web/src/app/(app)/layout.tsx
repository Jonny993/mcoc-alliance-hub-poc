import type { ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { AppShell } from "@/features/shell/app-shell";
import { classIconUrls } from "@/lib/assets";

export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <AppShell>{children}</AppShell>
    </ClassIconProvider>
  );
}
