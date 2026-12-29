import { Button } from "@mcoc/ui/button";
import { Chip } from "@mcoc/ui/chip";
import type { Route } from "next";
import Link from "next/link";

import { ActivityFilters, type FilterValues } from "./activity-filters";
import { DeviceIcon } from "./device-icon";
import { ActivityTable } from "./activity-table";
import { sectionName } from "./sections";
import type { ActivityFilter, ActivityRow, Person } from "./queries";
import { Ago } from "./when";

type Params = Record<string, string | undefined>;

/** The address of the page with some parameters changed; a changed filter goes back to page 1. */
function href(current: Params, change: Params): Route {
  const next: Params = { ...current, page: undefined, ...change };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) if (value) query.set(key, value);
  const text = query.toString();
  return (text ? `/activity?${text}` : "/activity") as Route;
}

function Dot({ online }: { online: boolean }) {
  return (
    <span
      aria-hidden
      className={`size-2.5 shrink-0 rounded-full ${online ? "bg-success" : "bg-fg-muted/50"}`}
    />
  );
}

function PersonRow({ person, params, now }: { person: Person; params: Params; now: number }) {
  return (
    <li className="border-line border-b last:border-b-0">
      <Link
        href={href(params, { user: person.userId })}
        className="hover:bg-surface-2/60 flex items-center gap-3 px-3 py-2.5"
      >
        <Dot online={person.online} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong flex items-center gap-1.5">
            <DeviceIcon device={person.device} />
            <span className="truncate">{person.name}</span>
          </span>
          <span className="text-fg-muted truncate text-[13px]">
            {person.where ? sectionName(person.where) : "No visit yet"}
          </span>
        </span>
        <span className="text-fg-muted shrink-0 text-[13px]">
          {person.online ? (
            "online"
          ) : person.lastSeenAt ? (
            <Ago at={person.lastSeenAt.toISOString()} now={now} />
          ) : (
            "never"
          )}
        </span>
      </Link>
    </li>
  );
}

/** Who is around: the people online now, then when the others were last seen. */
export function PresenceList({
  people,
  params,
  showAll,
  now,
}: {
  now: number;
  people: Person[];
  params: Params;
  showAll: boolean;
}) {
  const online = people.filter((person) => person.online);
  const others = people.filter((person) => !person.online);
  const shown = showAll ? others : others.slice(0, 5);
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2">
        <h2 className="text-overline text-fg-muted">Online now · {online.length}</h2>
        <ul className="border-line bg-surface rounded-card border">
          {online.length === 0 ? (
            <li className="text-fg-muted px-3 py-3 text-[13px]">Nobody right now.</li>
          ) : (
            online.map((person) => (
              <PersonRow key={person.userId} person={person} params={params} now={now} />
            ))
          )}
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-overline text-fg-muted">Last seen</h2>
        <ul className="border-line bg-surface rounded-card border">
          {shown.map((person) => (
            <PersonRow key={person.userId} person={person} params={params} now={now} />
          ))}
        </ul>
        {others.length > 5 && (
          <Link
            href={href(params, { people: showAll ? undefined : "all" })}
            className="text-accent-ink text-center text-[13px] font-semibold"
          >
            {showAll ? "Show fewer" : `Show all ${others.length}`}
          </Link>
        )}
      </section>
    </div>
  );
}

/** Filters (chips for the kind, selects for the rest) and the log. */
export function ActivityLog({
  rows,
  pages,
  filter,
  params,
  alliances,
  people,
  values,
  filtersActive,
}: {
  rows: ActivityRow[];
  /** How many pages the filter has, at least 1. */
  pages: number;
  filter: ActivityFilter;
  params: Params;
  alliances: { id: number; tag: string }[];
  people: Person[];
  values: FilterValues;
  filtersActive: boolean;
}) {
  const kinds: [string, string | undefined][] = [
    ["All", undefined],
    ["Visits", "visit"],
    ["Changes", "change"],
  ];
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-overline text-fg-muted">Log</h2>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {kinds.map(([label, kind]) => (
          <Chip key={label} asChild>
            <Link
              href={href(params, { kind })}
              aria-current={filter.kind === kind ? "true" : undefined}
            >
              {label}
            </Link>
          </Chip>
        ))}
      </div>
      <ActivityFilters
        values={values}
        people={people}
        alliances={alliances}
        active={filtersActive}
      />
      {rows.length === 0 ? (
        <p className="text-fg-muted text-body">Nothing recorded yet for this filter.</p>
      ) : (
        <ActivityTable
          showAlliance={values.alliance === "all"}
          rows={rows.map((row) => ({
            id: row.id,
            who: row.who,
            kind: row.kind,
            device: row.device,
            section: row.section,
            summary: row.summary,
            alliance: row.alliance,
            createdAt: row.createdAt.toISOString(),
            lastAt: row.lastAt.toISOString(),
          }))}
        />
      )}
      <div className="flex items-center justify-between gap-2">
        {filter.page > 0 ? (
          <Button asChild>
            <Link
              href={href(params, { page: filter.page > 1 ? String(filter.page - 1) : undefined })}
            >
              Newer
            </Link>
          </Button>
        ) : (
          <Button disabled>Newer</Button>
        )}
        <span className="text-fg-muted text-[13px]">
          Page {filter.page + 1} / {pages}
        </span>
        {filter.page + 1 < pages ? (
          <Button asChild>
            <Link href={href(params, { page: String(filter.page + 1) })}>Older</Link>
          </Button>
        ) : (
          <Button disabled>Older</Button>
        )}
      </div>
    </section>
  );
}
