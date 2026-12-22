/** Hosts a development machine answers on: itself and the private network ranges. */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "192.168.*.*", "10.*.*.*"].concat(
  Array.from({ length: 16 }, (_, index) => `172.${16 + index}.*.*`),
);

/** The same with any port, as Better Auth matches the `Host` header. */
export const localHostPatterns = LOCAL_HOSTS.flatMap((host) => [host, `${host}:*`]);

/**
 * In development, with no public address configured, the app is reached both as `localhost` and
 * by the computer's address on the network (from a phone): links and sign-in follow the request.
 * Never on Vercel nor in a production build.
 */
export function followsLocalHost(env: {
  NODE_ENV?: string | undefined;
  VERCEL_ENV?: string | undefined;
  BETTER_AUTH_URL?: string | undefined;
}): boolean {
  if (env.NODE_ENV !== "development" || env.VERCEL_ENV) return false;
  return !env.BETTER_AUTH_URL || new URL(env.BETTER_AUTH_URL).hostname === "localhost";
}
