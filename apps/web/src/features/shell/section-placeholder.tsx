import { PageTitle } from "@mcoc/ui/page-title";

import { sections } from "./navigation";

/** Temporary page body for a section that a later milestone delivers. */
export function SectionPlaceholder({ id }: { id: keyof typeof sections }) {
  const section = sections[id];
  if (!section) return null;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PageTitle>{section.title}</PageTitle>
      <section className="rounded-card border-line bg-surface flex flex-col gap-2 border p-4">
        <span className="text-overline text-fg-muted uppercase">Coming in {section.milestone}</span>
        <p className="text-body text-fg">{section.summary}</p>
      </section>
    </div>
  );
}
