import type { ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { canManageAlliance } from "@/features/alliance/permissions";
import { getAllianceName } from "@/features/alliance/queries";
import { AppShell } from "@/features/shell/app-shell";
import { classIconUrls } from "@/lib/assets";

export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  const allianceName = await getAllianceName();
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <AppShell allianceName={allianceName} showHub={canManageAlliance()}>
        {children}
      </AppShell>
    </ClassIconProvider>
  );
}
