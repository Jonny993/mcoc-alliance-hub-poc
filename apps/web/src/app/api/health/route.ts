import { getHealthReport } from "@/features/health/queries";

export const dynamic = "force-dynamic";

/** Liveness and readiness probe. 200 when every check passes, 503 otherwise. */
export async function GET(): Promise<Response> {
  const report = await getHealthReport();
  return Response.json(report, {
    status: report.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
