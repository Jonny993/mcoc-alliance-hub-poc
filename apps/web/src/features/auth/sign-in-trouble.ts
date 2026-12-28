import { providerOptions, type LoginProvider } from "./providers";

/** Set in the tab that leaves for a provider, so it can tell, on coming back, that nothing arrived. */
export const SIGN_IN_STARTED_KEY = "mcoc-sign-in-started";

/** Where a failed round trip lands: the sign-in page, which says which method was in use. */
export function signInErrorPath(provider: LoginProvider, next: string): string {
  const params = new URLSearchParams({ provider });
  if (next !== "/") params.set("next", next);
  return `/login?${params.toString()}`;
}

/** The method named in the address of a failed return, when it is one we offer. */
export function failedProvider(value: string | string[] | undefined): LoginProvider | null {
  const id = Array.isArray(value) ? value[0] : value;
  return providerOptions.find((option) => option.id === id)?.id ?? null;
}

/**
 * LINE opens its own app to sign in and sends the person back to their normal browser, not to a
 * private tab, which does not hold the cookie the return needs (developers.line.biz documents
 * `disable_auto_login` to keep everything in the browser).
 */
export const lineInBrowserParams = { disable_auto_login: "true" } as const;
