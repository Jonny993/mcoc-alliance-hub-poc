import type { ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { UserMenu } from "@/features/auth/user-menu";
import { AppShell } from "@/features/shell/app-shell";
import { authEnabled } from "@/lib/auth";
import { classIconUrls } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <AppShell account={authEnabled() ? <UserMenu /> : null}>{children}</AppShell>
    </ClassIconProvider>
  );
}
