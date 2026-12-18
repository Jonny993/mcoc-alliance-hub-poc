import { membersToCsv } from "@/features/alliance/csv";
import { getAlliance } from "@/features/alliance/queries";

export const dynamic = "force-dynamic";

/** Members of the alliance as CSV, in the same format the import reads. */
export async function GET() {
  const overview = await getAlliance().catch(() => null);
  if (!overview) return new Response("No alliance", { status: 404 });
  return new Response(membersToCsv(overview.members), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="alliance-members.csv"',
    },
  });
}
