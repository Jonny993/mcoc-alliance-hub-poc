import type { Metadata } from "next";

import { PageTitle } from "@mcoc/ui/page-title";

import { ThemePicker } from "@/features/settings/theme-picker";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageTitle>Settings</PageTitle>
      <ThemePicker />
      <p className="text-small text-fg-muted">The theme is saved on this device.</p>
    </div>
  );
}
