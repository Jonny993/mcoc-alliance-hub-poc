import { getViewer } from "@/features/auth/access";
import { getNoticeCounts } from "@/features/notifications/queries";

export const dynamic = "force-dynamic";

/** The counts of the shell, asked when the app comes back to the front or a push arrives. */
export async function GET() {
  if (!(await getViewer()).signedIn) return new Response(null, { status: 401 });
  return Response.json(await getNoticeCounts(), { headers: { "Cache-Control": "no-store" } });
}
