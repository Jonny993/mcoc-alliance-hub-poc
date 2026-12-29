import { SectionTour } from "@/features/guide/section-tour";
import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { canEditGame, isHubAdmin } from "@/features/alliance/permissions";
import { CalendarSettings } from "@/features/calendar/calendar-settings";
import { AscensionLimitsForm } from "@/features/game/ascension-limits-form";
import type { AscensionLimits } from "@/features/game/limits";
import { getAscensionLimits } from "@/features/game/queries";

export const metadata: Metadata = { title: "Game settings" };
export const dynamic = "force-dynamic";

export default async function GameSettingsPage({
  searchParams,
}: PageProps<"/commons/game-settings">) {
  if (!(await canEditGame())) redirect("/dashboard");
  const hubAdmin = await isHubAdmin();
  let limits: AscensionLimits | undefined;
  try {
    // The game's limits are the hub admin's alone.
    if (hubAdmin) limits = await getAscensionLimits();
  } catch (error) {
    console.error("Game settings unavailable", error);
  }
  const requested = Number((await searchParams).period);
  return (
    <div className="page-container">
      <SectionTour tour="game-settings" role="officer" />
      <PageTitle help={<GuideHelp topic="game-settings" />}>Game settings</PageTitle>
      {!hubAdmin ? null : limits ? (
        <AscensionLimitsForm limits={limits} />
      ) : (
        // Without the stored values the form could overwrite them with the defaults.
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The game settings are not available right now. Try again in a moment.
        </p>
      )}
      <CalendarSettings requested={requested} canEditDates={hubAdmin} />
    </div>
  );
}
