import "server-only";

import { champions, warPlans, type ChampionClass, type WarPlanData } from "@mcoc/db/schema";
import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import { readPlanData } from "./plan-schema";

export interface ChampionRef {
  slug: string;
  name: string;
  championClass: ChampionClass;
  imageUrl: string | null;
}

export interface PlanListItem {
  id: number;
  name: string;
}

export interface LoadedPlan extends PlanListItem {
  map: string;
  data: WarPlanData;
  updatedAt: Date;
}

export async function listPlans(): Promise<PlanListItem[]> {
  return db()
    .select({ id: warPlans.id, name: warPlans.name })
    .from(warPlans)
    .orderBy(asc(warPlans.id));
}

export async function getPlan(id: number): Promise<LoadedPlan | null> {
  const [row] = await db().select().from(warPlans).where(eq(warPlans.id, id)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    map: row.map,
    data: readPlanData(row.data),
    updatedAt: row.updatedAt,
  };
}

/** Every champion, small enough to send to the picker (about 340 rows). */
export async function listChampionRefs(): Promise<ChampionRef[]> {
  return db()
    .select({
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
    })
    .from(champions)
    .orderBy(asc(champions.name));
}
