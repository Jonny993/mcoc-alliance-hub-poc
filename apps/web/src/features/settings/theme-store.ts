import { defaultTheme, isThemeId, type ThemeId } from "@mcoc/ui/themes";

import { THEME_STORAGE_KEY } from "./theme-script";

const listeners = new Set<() => void>();

/** The theme on `<html data-theme>`: the source of truth after the inline script ran. */
export function getTheme(): ThemeId {
  const current = document.documentElement.dataset.theme;
  return isThemeId(current) ? current : defaultTheme;
}

export function getServerTheme(): ThemeId {
  return defaultTheme;
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Applies a theme now and keeps it on this device. */
export function setTheme(id: ThemeId): void {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Private mode or storage disabled: the choice lasts for this visit.
  }
  for (const listener of listeners) listener();
}
