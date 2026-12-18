import type { ReactNode } from "react";

import { UserMenu } from "@/features/auth/user-menu";
import { AppShell } from "@/features/shell/app-shell";
import { authEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AppShell account={authEnabled() ? <UserMenu /> : null}>{children}</AppShell>;
}
