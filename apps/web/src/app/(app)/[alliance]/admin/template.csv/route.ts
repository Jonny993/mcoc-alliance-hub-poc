import { CSV_HEADER, TEMPLATE_ROWS, toCsv } from "@/features/alliance/csv";

/** Empty members file with the right columns and three example rows (delete them before import). */
export function GET() {
  return new Response(toCsv([[...CSV_HEADER], ...TEMPLATE_ROWS]), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="alliance-members-template.csv"',
    },
  });
}
