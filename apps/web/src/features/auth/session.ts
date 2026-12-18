import "server-only";

import { headers } from "next/headers";

import { auth, authEnabled } from "@/lib/auth";

export interface SessionUser {
  id: string;
  name: string;
  image: string | null;
}

/** The signed-in user of this request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!authEnabled()) return null;
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, image } = session.user;
  return { id, name, image: image ?? null };
}

/** Public address of the app, for links that leave it (invites). */
export async function appOrigin(): Promise<string> {
  const configured = process.env.BETTER_AUTH_URL;
  if (configured) return new URL(configured).origin;
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
