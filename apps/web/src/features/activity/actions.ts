"use server";

import { z } from "zod";

import { recordVisit } from "./record";

/** Called by the browser when the person opens a page. */
export async function logVisit(pathname: string): Promise<void> {
  const parsed = z.string().max(200).startsWith("/").safeParse(pathname);
  if (parsed.success) await recordVisit(parsed.data);
}
