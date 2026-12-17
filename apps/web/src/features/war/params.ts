import { z } from "zod";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const schema = z.object({
  plan: z.coerce.number().int().positive().optional().catch(undefined),
  bg: z.coerce.number().int().min(1).max(3).catch(1),
  node: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
});

export interface WarParams {
  plan?: number | undefined;
  bg: 1 | 2 | 3;
  node?: number | undefined;
}

export function parseWarParams(params: Record<string, string | string[] | undefined>): WarParams {
  const parsed = schema.parse({
    plan: first(params.plan),
    bg: first(params.bg) ?? 1,
    node: first(params.node),
  });
  return { plan: parsed.plan, bg: parsed.bg as 1 | 2 | 3, node: parsed.node };
}

/** URL of the war page with the given state; the node is dropped unless set. */
export function warHref({
  plan,
  bg,
  node,
}: {
  plan?: number | undefined;
  bg?: number | undefined;
  node?: number | undefined;
}) {
  const query = new URLSearchParams();
  if (plan) query.set("plan", String(plan));
  if (bg && bg !== 1) query.set("bg", String(bg));
  if (node) query.set("node", String(node));
  const search = query.toString();
  return search ? `/war?${search}` : "/war";
}
