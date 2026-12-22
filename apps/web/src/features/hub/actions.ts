"use server";

import { redirect } from "next/navigation";

import { getMyAlliances, rememberAlliance } from "@/features/auth/access";

/** Enters one of the viewer's alliances. */
export async function enterAlliance(formData: FormData): Promise<void> {
  const id = Number(formData.get("allianceId"));
  const mine = await getMyAlliances();
  if (!mine.some((alliance) => alliance.id === id)) redirect("/hub");
  await rememberAlliance(id);
  redirect("/war");
}
