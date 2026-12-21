import type { Metadata, Route } from "next";
import Link from "next/link";

import { PageTitle } from "@mcoc/ui/page-title";

import { canManageAlliance } from "@/features/alliance/permissions";
import { getAllianceSummaries, type AllianceSummary } from "@/features/alliance/queries";

export const metadata: Metadata = { title: "Alliances" };
export const dynamic = "force-dynamic";

/**
 * The hub: every alliance this app holds. Entering one shows only that alliance's roster, war
 * and defense. For now the app works on the first alliance; choosing another arrives with accounts.
 */
export default async function HubPage() {
  // Only the admin of the hub sees every alliance; officers and members stay in theirs.
  if (!canManageAlliance()) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <PageTitle>Alliances</PageTitle>
        <p className="rounded-card border-line bg-surface text-fg-muted border p-4">
          Only the admin can see all the alliances of the hub.
        </p>
      </div>
    );
  }
  let alliances: AllianceSummary[] = [];
  let failed = false;
  try {
    alliances = await getAllianceSummaries();
  } catch (error) {
    console.error("Alliances unavailable", error);
    failed = true;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageTitle>Alliances</PageTitle>
      {failed ? (
        <p role="alert" className="rounded-card border-line bg-surface text-fg-muted border p-4">
          The alliances are not available right now. Try again in a moment.
        </p>
      ) : alliances.length === 0 ? (
        <p className="rounded-card border-line bg-surface text-fg-muted border p-4">
          There is no alliance yet. Create one in{" "}
          <Link href={"/admin" as Route} className="text-accent-ink underline">
            Admin
          </Link>
          .
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {alliances.map((alliance, index) => (
              <li
                key={alliance.id}
                aria-current={index === 0 ? "true" : undefined}
                className="rounded-card border-line bg-surface aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft flex items-center justify-between gap-3 border px-4 py-3"
              >
                <span className="text-body-strong truncate">{alliance.name}</span>
                {index === 0 && <span className="text-small text-fg-muted shrink-0">In use</span>}
              </li>
            ))}
          </ul>
          <p className="text-small text-fg-muted">
            The app works on the first alliance for now. Choosing which one to enter arrives with
            accounts.
          </p>
        </>
      )}
    </div>
  );
}
