import "server-only";

import { getViewer } from "@/features/auth/access";

/** Only the admin of the hub creates alliances and manages members, invites and accounts. */
export async function canManageAlliance(): Promise<boolean> {
  return (await getViewer()).hubAdmin;
}
