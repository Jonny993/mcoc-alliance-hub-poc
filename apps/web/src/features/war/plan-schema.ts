import type { WarNodePlan, WarPlanData } from "@mcoc/db/schema";
import { z } from "zod";

import { allNodes } from "./map";

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

/** https URLs only; video links are opened in a new tab. */
const videoUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Paste a full https:// link");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? undefined : value))
    .optional();

/** What the node panel submits. Empty fields clear the value. */
export const nodeInputSchema = z.object({
  planId: z.coerce.number().int().positive(),
  bg: z.coerce.number().int().min(1).max(3),
  node: z.coerce.number().int().min(1).max(50),
  defender: z.union([slug, z.literal("")]).transform((value) => value || undefined),
  attacker: z.union([slug, z.literal("")]).transform((value) => value || undefined),
  player: optionalText(40),
  strategy: optionalText(1000),
  videoUrl: z.union([videoUrl, z.literal("")]).transform((value) => value || undefined),
});

export type NodeInput = z.infer<typeof nodeInputSchema>;

export const bansInputSchema = z.object({
  planId: z.coerce.number().int().positive(),
  bans: z.array(slug).max(6),
});

const nodePlanSchema = z
  .object({
    defender: slug.optional().catch(undefined),
    attacker: slug.optional().catch(undefined),
    player: z.string().max(40).optional().catch(undefined),
    strategy: z.string().max(1000).optional().catch(undefined),
    videoUrl: z.string().max(300).optional().catch(undefined),
  })
  .catch({});

const battlegroupSchema = z
  .object({ nodes: z.record(z.string(), nodePlanSchema).catch({}) })
  .catch({ nodes: {} });

/** Reads a stored plan defensively: unknown or broken parts are dropped, never thrown. */
export function readPlanData(value: unknown): WarPlanData {
  const parsed = z
    .object({
      bans: z.array(slug).max(6).catch([]),
      tactic: z.string().max(200).optional().catch(undefined),
      battlegroups: z.array(battlegroupSchema).catch([]),
    })
    .catch({ bans: [], battlegroups: [] })
    .parse(value);
  const bgs = [0, 1, 2].map((index) => {
    const nodes: Record<string, WarNodePlan> = {};
    for (const [key, node] of Object.entries(parsed.battlegroups[index]?.nodes ?? {})) {
      if (allNodes.includes(Number(key))) nodes[key] = node;
    }
    return { nodes };
  }) as WarPlanData["battlegroups"];
  return { bans: parsed.bans, tactic: parsed.tactic, battlegroups: bgs };
}

/** The plan with one node replaced; an empty node is removed. */
export function withNode(data: WarPlanData, input: NodeInput): WarPlanData {
  const node: WarNodePlan = {};
  if (input.defender) node.defender = input.defender;
  if (input.attacker) node.attacker = input.attacker;
  if (input.player) node.player = input.player;
  if (input.strategy) node.strategy = input.strategy;
  if (input.videoUrl) node.videoUrl = input.videoUrl;

  const battlegroups = data.battlegroups.map((bg, index) => {
    if (index !== input.bg - 1) return bg;
    const nodes = { ...bg.nodes };
    if (Object.keys(node).length === 0) delete nodes[String(input.node)];
    else nodes[String(input.node)] = node;
    return { nodes };
  }) as WarPlanData["battlegroups"];
  return { ...data, battlegroups };
}
