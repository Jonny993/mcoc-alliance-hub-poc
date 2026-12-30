"use client";

import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mcoc/ui/table";
import { Eye } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { DeviceIcon } from "./device-icon";
import { deviceName, type Device } from "./device";
import { sectionName } from "./sections";
import { Span } from "./when";

export interface LogRow {
  id: number;
  who: string;
  kind: "visit" | "change";
  device: Device | null;
  section: string;
  summary: string;
  alliance: string | null;
  createdAt: string;
  lastAt: string;
}

const what = (row: LogRow) => (row.kind === "visit" ? "Opened" : row.summary);

/** `visit` or `change`; always the same size, so the columns stay in line. */
function KindBadge({ kind }: { kind: LogRow["kind"] }) {
  return (
    <Badge tone={kind === "visit" ? "neutral" : "accent"} className="w-16 justify-center">
      {kind}
    </Badge>
  );
}

/** One line with "…"; an eye shows only when the text is cut, to say the full text is in the dialog. */
function CutText({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setCut(el.scrollWidth > el.clientWidth);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <span ref={ref} className="min-w-0 flex-1 truncate">
        {children}
      </span>
      {cut && <Eye aria-label="Show the full text" className="text-fg-muted size-4 shrink-0" />}
    </span>
  );
}

/**
 * Room the pager needs under the log: its height, the gap above it and the same 1rem from the
 * bottom of the window as the account card in the side menu. On a phone there is the bottom menu
 * and the page padding as well.
 */
const BELOW_TABLE = 98;
const BELOW_LIST = 208;
/** Never shorter than this: six rows of the phone list, a few rows of the table. */
const MIN_LIST = 404;
const MIN_TABLE = 240;

/**
 * Sets `--fit` to the height left between the top of the element and the bottom of the window,
 * so the log plus the pager fit on screen and only the rows scroll.
 */
function useFitHeight<T extends HTMLElement>(below: number, min: number) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const room = window.innerHeight - (el.getBoundingClientRect().top + window.scrollY) - below;
      el.style.setProperty("--fit", `${Math.max(room, min)}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [below, min]);
  return ref;
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-overline text-fg-muted">{label}</dt>
      <dd className="text-body break-words">{children}</dd>
    </div>
  );
}

/**
 * The log: one line per entry, the same columns on every row (type, section, who, when, what).
 * The first four columns take what they need, so names are rarely cut; What gets the rest on one
 * line, with an eye when it is cut. Tapping a row opens the whole entry in a dialog. The log fills the window height left
 * under it and scrolls inside itself when it has more rows, with the header kept in view.
 */
export function ActivityTable({
  rows,
  showAlliance,
}: {
  rows: LogRow[];
  /** False when the log is already about one alliance: the tag would repeat on every row. */
  showAlliance: boolean;
}) {
  const [open, setOpen] = useState<LogRow | null>(null);
  const listRef = useFitHeight<HTMLUListElement>(BELOW_LIST, MIN_LIST);
  const tableRef = useFitHeight<HTMLDivElement>(BELOW_TABLE, MIN_TABLE);
  return (
    <>
      <ul
        ref={listRef}
        className="border-line bg-surface rounded-card max-h-(--fit) overflow-y-auto border md:hidden"
      >
        {rows.map((row) => (
          <li key={row.id} className="border-line border-b last:border-b-0">
            <button
              type="button"
              onClick={() => setOpen(row)}
              className="hover:bg-surface-2/60 flex w-full flex-col gap-1 px-3 py-2.5 text-left"
            >
              <span className="flex items-center gap-2">
                <KindBadge kind={row.kind} />
                <span className="text-body-strong flex min-w-0 flex-1 items-center gap-1.5">
                  <DeviceIcon device={row.device} />
                  <span className="truncate">{row.who}</span>
                </span>
                <span className="text-fg-muted shrink-0 text-[13px]">
                  <Span from={row.createdAt} to={row.lastAt} />
                </span>
              </span>
              <CutText className="text-fg-muted text-[13px]">
                {sectionName(row.section)}
                {showAlliance && row.alliance ? ` · ${row.alliance}` : ""} · {what(row)}
              </CutText>
            </button>
          </li>
        ))}
      </ul>
      <div ref={tableRef} className="hidden md:block">
        <Table containerClassName="max-h-(--fit)">
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Who</TableHead>
              <TableHead>When</TableHead>
              <TableHead className="w-full">What</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => setOpen(row)}>
                <TableCell>
                  <KindBadge kind={row.kind} />
                </TableCell>
                <TableCell>
                  {sectionName(row.section)}
                  {showAlliance && row.alliance ? (
                    <span className="text-fg-muted"> · {row.alliance}</span>
                  ) : null}
                </TableCell>
                <TableCell>
                  <span className="flex max-w-56 items-center gap-1.5">
                    <DeviceIcon device={row.device} />
                    <span className="truncate">{row.who}</span>
                  </span>
                </TableCell>
                <TableCell>
                  <Span from={row.createdAt} to={row.lastAt} />
                </TableCell>
                <TableCell className="max-w-0">
                  <CutText>{what(row)}</CutText>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>{open.kind === "visit" ? "Visit" : "Change"}</DialogTitle>
                <DialogDescription>
                  {sectionName(open.section)}
                  {open.alliance ? ` · ${open.alliance}` : ""}
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                <dl className="flex flex-col gap-4">
                  <Detail label="Who">
                    <span className="flex items-center gap-2">
                      <DeviceIcon device={open.device} />
                      {open.who}
                    </span>
                  </Detail>
                  {open.device && <Detail label="Device">{deviceName(open.device)}</Detail>}
                  <Detail label="When">
                    <Span from={open.createdAt} to={open.lastAt} />
                  </Detail>
                  <Detail label="What">{what(open)}</Detail>
                </dl>
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Close</Button>
                </DialogClose>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
