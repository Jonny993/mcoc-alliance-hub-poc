import { membersToCsv } from "@/features/alliance/csv";
import { canManageAlliance } from "@/features/alliance/permissions";
import { getAlliance } from "@/features/alliance/queries";

export const dynamic = "force-dynamic";

/** Members of the alliance as CSV, in the same format the import reads. */
export async function GET() {
  if (!(await canManageAlliance())) return new Response("Forbidden", { status: 403 });
  const overview = await getAlliance().catch(() => null);
  if (!overview) return new Response("No alliance", { status: 404 });
  return new Response(membersToCsv(overview.members), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="alliance-members.csv"',
    },
  });
}
