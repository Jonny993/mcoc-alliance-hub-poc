import { MAX_ALLIANCE_MEMBERS, MEMBERS_PER_BATTLEGROUP, type Battlegroup } from "@mcoc/db/schema";

import { countByBattlegroup, memberInputSchema, type MemberInput } from "./schema";

export const CSV_HEADER = ["in_game_name", "telegram_name", "battlegroup", "role"] as const;

/** Rows shown in the downloadable template. */
export const TEMPLATE_ROWS: string[][] = [
  ["Aegis", "@aegis_tg", "1", "officer"],
  ["Blaze", "@blaze_tg", "1", "member"],
  ["Cinder", "", "2", "member"],
];

/** Excel reads a cell starting with one of these as a formula. */
const FORMULA_START = /^[=+\-@]/;

function escapeCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",;\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n") + "\r\n";
}

export function membersToCsv(
  members: readonly {
    inGameName: string;
    telegramName: string | null;
    battlegroup: number;
    role: string;
  }[],
): string {
  return toCsv([
    [...CSV_HEADER],
    ...members.map((member) => [
      member.inGameName,
      member.telegramName ? `@${member.telegramName}` : "",
      String(member.battlegroup),
      member.role,
    ]),
  ]);
}

/** Splits CSV text into rows. The delimiter (comma or semicolon, as Excel writes it) is detected. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]!;
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else cell += char;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim() !== ""));
}

export interface ImportIssue {
  /** 1-based line number in the file (the header is line 1). */
  line: number;
  message: string;
}

export interface ParsedImport {
  members: MemberInput[];
  issues: ImportIssue[];
}

const normalizeHeader = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

/** Validates an uploaded members file. Nothing is imported unless `issues` is empty. */
export function parseMembersCsv(text: string): ParsedImport {
  const rows = parseCsv(text);
  const header = (rows[0] ?? []).map(normalizeHeader);
  const column = (name: string) => header.indexOf(name);
  const nameColumn = column("in_game_name");
  const groupColumn = column("battlegroup");
  if (nameColumn < 0 || groupColumn < 0) {
    return {
      members: [],
      issues: [
        {
          line: 1,
          message:
            "The first line must have the columns in_game_name and battlegroup (see the template).",
        },
      ],
    };
  }
  const telegramColumn = column("telegram_name");
  const roleColumn = column("role");
  const members: MemberInput[] = [];
  const issues: ImportIssue[] = [];
  const seen = new Map<string, number>();

  for (const [offset, cells] of rows.slice(1).entries()) {
    const line = offset + 2;
    // Undo the apostrophe added on export to keep Excel from reading a cell as a formula.
    const cell = (index: number) =>
      index >= 0 ? (cells[index] ?? "").trim().replace(/^'(?=[=+\-@])/, "") : "";
    const parsed = memberInputSchema.safeParse({
      inGameName: cell(nameColumn),
      telegramName: cell(telegramColumn),
      battlegroup: cell(groupColumn).replace(/^bg\s*/i, ""),
      role: (cell(roleColumn) || "member").toLowerCase(),
    });
    if (!parsed.success) {
      issues.push({ line, message: parsed.error.issues[0]?.message ?? "Invalid row" });
      continue;
    }
    const key = parsed.data.inGameName.toLowerCase();
    const first = seen.get(key);
    if (first) {
      issues.push({ line, message: `${parsed.data.inGameName} is already on line ${first}.` });
      continue;
    }
    seen.set(key, line);
    members.push(parsed.data);
  }
  if (members.length === 0 && issues.length === 0) {
    issues.push({ line: 1, message: "The file has no members." });
  }
  return { members, issues };
}

/** Whether the new members fit next to the existing ones. Returns the problems, if any. */
export function checkImportLimits(
  existing: readonly { battlegroup: number }[],
  incoming: readonly { battlegroup: number }[],
): string[] {
  const problems: string[] = [];
  if (existing.length + incoming.length > MAX_ALLIANCE_MEMBERS) {
    problems.push(
      `The alliance would have ${existing.length + incoming.length} members (maximum ${MAX_ALLIANCE_MEMBERS}).`,
    );
  }
  const current = countByBattlegroup(existing);
  const added = countByBattlegroup(incoming);
  for (const group of [1, 2, 3] as Battlegroup[]) {
    if (current[group] + added[group] > MEMBERS_PER_BATTLEGROUP) {
      problems.push(
        `Battlegroup ${group} would have ${current[group] + added[group]} members (maximum ${MEMBERS_PER_BATTLEGROUP}).`,
      );
    }
  }
  return problems;
}
