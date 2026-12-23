/**
 * LINE gives an email only after a manual review of the app, and never a verified one. We do not
 * ask for it: the account gets a placeholder address, which can never match a hub admin.
 */
export function lineProfileToUser(profile: { sub: string }) {
  return { email: `line-${profile.sub}@line.invalid`, emailVerified: false };
}
