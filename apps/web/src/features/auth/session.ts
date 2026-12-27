import "server-only";

import { headers } from "next/headers";

import { auth, authEnabled } from "@/lib/auth";
import { followsLocalHost } from "@/lib/local-network";

export interface SessionUser {
  id: string;
  name: string;
  image: string | null;
  email: string;
  emailVerified: boolean;
}

/** The signed-in user of this request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!authEnabled()) return null;
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, image, email, emailVerified } = session.user;
  return { id, name, image: image ?? null, email, emailVerified };
}

/** The id of the sign-in of this request, or null. */
export async function getSessionId(): Promise<string | null> {
  if (!authEnabled()) return null;
  const session = await auth().api.getSession({ headers: await headers() });
  return session?.session.id ?? null;
}

/** Public address of the app, for links that leave it (invites). */
export async function appOrigin(): Promise<string> {
  const configured = process.env.BETTER_AUTH_URL;
  const local = followsLocalHost(process.env);
  if (configured && !local) return new URL(configured).origin;
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (local || host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
