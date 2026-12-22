export type LoginProvider = "google" | "discord" | "telegram" | "line";

export interface ProviderOption {
  id: LoginProvider;
  name: string;
  /** The provider id Better Auth knows. */
  socialId: string;
}

/** The sign-in methods, in the order they are offered. */
export const providerOptions: ProviderOption[] = [
  { id: "google", name: "Google", socialId: "google" },
  { id: "discord", name: "Discord", socialId: "discord" },
  // Telegram signs in with OpenID Connect, under the id its plugin gives that flow.
  { id: "telegram", name: "Telegram", socialId: "telegram-oidc" },
  { id: "line", name: "LINE", socialId: "line" },
];

/** What to say when Better Auth refuses to connect or disconnect a method. */
export function linkErrorMessage(code: string): string {
  switch (code.toLowerCase()) {
    case "account_already_linked_to_different_user":
      return "That account already has its own profile. Sign in with it, delete that profile, then connect it here.";
    case "session_not_fresh":
    case "session_expired":
      return "For safety, sign out and sign in again, then retry.";
    case "failed_to_unlink_last_account":
      return "You cannot disconnect your only sign-in method.";
    default:
      return "That did not work. Try again.";
  }
}
