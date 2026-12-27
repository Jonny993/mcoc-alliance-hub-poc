import { createHash, timingSafeEqual } from "node:crypto";

import { openDueWars } from "@/features/calendar/open-due";
import { serverEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Called on war days by the workflow "Open wars", with the secret of the attack reminder. */
export async function POST(request: Request): Promise<Response> {
  const secret = serverEnv().REMINDER_SECRET;
  if (!secret) return Response.json({ error: "Scheduled calls are not set up" }, { status: 503 });
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  const result = await openDueWars(new Date());
  return Response.json(result, {
    status: result.failed > 0 ? 500 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
