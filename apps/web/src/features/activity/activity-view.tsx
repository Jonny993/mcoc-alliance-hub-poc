import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { Chip } from "@mcoc/ui/chip";
import { NativeSelect } from "@mcoc/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mcoc/ui/table";
import type { Route } from "next";
import Link from "next/link";

import { loggedSections } from "./paths";
import type { ActivityFilter, ActivityRow, Person } from "./queries";
import { Ago, When } from "./when";

const sectionNames: Record<string, string> = {
  war: "War plan",
  defense: "Defense",
  counters: "Counters",
  videos: "Fight videos",
  roster: "Roster",
  members: "Members",
  stats: "Stats",
  admin: "Alliance settings",
  season: "War season",
  champions: "Champions",
  relics: "Relics",
  "game-settings": "Game settings",
  dashboard: "Dashboard",
  settings: "Settings",
  guide: "Guide",
  notifications: "Notifications",
};
const sectionName = (id: string) => sectionNames[id] ?? id;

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
          <span className="text-body-strong truncate">{person.name}</span>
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

function KindBadge({ row }: { row: ActivityRow }) {
  return row.kind === "visit" ? <Badge>visit</Badge> : <Badge tone="accent">change</Badge>;
}

function what(row: ActivityRow): string {
  return row.kind === "visit" ? "Opened" : row.summary;
}

/** Filters (chips for the kind, selects for the rest) and the log: a list on a phone, a table from the tablet up. */
export function ActivityLog({
  rows,
  more,
  filter,
  params,
  alliances,
  personName,
}: {
  rows: ActivityRow[];
  more: boolean;
  filter: ActivityFilter;
  params: Params;
  alliances: { id: number; tag: string }[];
  personName: string | undefined;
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
        {personName && (
          <Chip asChild>
            <Link href={href(params, { user: undefined })} aria-current="true">
              {personName} ✕
            </Link>
          </Chip>
        )}
      </div>
      <form action="/activity" className="flex flex-wrap items-center gap-2">
        {params.kind && <input type="hidden" name="kind" value={params.kind} />}
        {params.user && <input type="hidden" name="user" value={params.user} />}
        <div className="w-40">
          <NativeSelect name="section" defaultValue={filter.section ?? ""} aria-label="Section">
            <option value="">Any section</option>
            {loggedSections.map((id) => (
              <option key={id} value={id}>
                {sectionName(id)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="w-40">
          <NativeSelect
            name="alliance"
            defaultValue={filter.allianceId ? String(filter.allianceId) : ""}
            aria-label="Alliance"
          >
            <option value="">Any alliance</option>
            {alliances.map((alliance) => (
              <option key={alliance.id} value={alliance.id}>
                {alliance.tag}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit">Filter</Button>
      </form>
      {rows.length === 0 ? (
        <p className="text-fg-muted text-body">Nothing recorded yet for this filter.</p>
      ) : (
        <>
          <ul className="border-line bg-surface rounded-card border md:hidden">
            {rows.map((row) => (
              <li
                key={row.id}
                className="border-line flex flex-col gap-1 border-b px-3 py-2.5 last:border-b-0"
              >
                <div className="flex items-center gap-2">
                  <span className="text-body-strong min-w-0 flex-1 truncate">{row.who}</span>
                  <KindBadge row={row} />
                  <span className="text-fg-muted shrink-0 text-[13px]">
                    <When at={row.lastAt.toISOString()} />
                  </span>
                </div>
                <p className="text-fg-muted text-[13px]">
                  {sectionName(row.section)}
                  {row.alliance ? ` · ${row.alliance}` : ""} · {what(row)}
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Alliance</TableHead>
                  <TableHead>What</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <When at={row.lastAt.toISOString()} />
                    </TableCell>
                    <TableCell>{row.who}</TableCell>
                    <TableCell>
                      <KindBadge row={row} />
                    </TableCell>
                    <TableCell>{sectionName(row.section)}</TableCell>
                    <TableCell>{row.alliance ?? "—"}</TableCell>
                    <TableCell className="whitespace-normal">{what(row)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      <div className="flex items-center justify-between">
        {filter.page > 0 ? (
          <Link
            href={href(params, { page: filter.page > 1 ? String(filter.page - 1) : undefined })}
            className="text-accent-ink text-[13px] font-semibold"
          >
            Newer
          </Link>
        ) : (
          <span />
        )}
        {more && (
          <Link
            href={href(params, { page: String(filter.page + 1) })}
            className="text-accent-ink text-[13px] font-semibold"
          >
            Older
          </Link>
        )}
      </div>
    </section>
  );
}
