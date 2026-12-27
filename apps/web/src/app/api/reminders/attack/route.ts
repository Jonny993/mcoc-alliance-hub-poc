import { createHash, timingSafeEqual } from "node:crypto";

import { remindDue } from "@/features/attack-check/remind";
import { serverEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Called every hour by the workflow "Attack reminder", which knows the secret. */
export async function POST(request: Request): Promise<Response> {
  const secret = serverEnv().REMINDER_SECRET;
  if (!secret) return Response.json({ error: "Reminders are not set up" }, { status: 503 });
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  const result = await remindDue(new Date());
  return Response.json(result, {
    status: result.failed > 0 ? 500 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
