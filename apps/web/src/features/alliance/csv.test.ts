import { describe, expect, it } from "vitest";

import {
  checkImportLimits,
  CSV_HEADER,
  membersToCsv,
  parseCsv,
  parseMembersCsv,
  TEMPLATE_ROWS,
  toCsv,
} from "./csv";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF and a BOM", () => {
    const text = '\uFEFFa,b\r\n"x, y","say ""hi"""\r\n';
    expect(parseCsv(text)).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });

  it("detects the semicolon Excel uses in Italian locales", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("skips blank lines", () => {
    expect(parseCsv("a,b\n\n,\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("parseMembersCsv", () => {
  it("parses the template", () => {
    const result = parseMembersCsv(toCsv([[...CSV_HEADER], ...TEMPLATE_ROWS]));
    expect(result.issues).toEqual([]);
    expect(result.members).toHaveLength(3);
    expect(result.members[0]).toMatchObject({
      inGameName: "Aegis",
      battlegroup: 1,
      role: "officer",
    });
  });

  it("still reads an older file with a telegram_name column", () => {
    const result = parseMembersCsv(
      "in_game_name,telegram_name,battlegroup,role\nAegis,@aegis_tg,1,officer",
    );
    expect(result.issues).toEqual([]);
    expect(result.members[0]).toEqual({ inGameName: "Aegis", battlegroup: 1, role: "officer" });
  });

  it("accepts BG prefixes, a missing role and any column order", () => {
    const result = parseMembersCsv("battlegroup,in_game_name\nBG 2,Thor\nbg3,Loki");
    expect(result.issues).toEqual([]);
    expect(result.members.map((m) => [m.inGameName, m.battlegroup, m.role])).toEqual([
      ["Thor", 2, "member"],
      ["Loki", 3, "member"],
    ]);
  });

  it("reports the line of each invalid row and duplicates", () => {
    const result = parseMembersCsv(
      "in_game_name,battlegroup,role\nThor,4,member\n,1,member\nLoki,1,king\nOdin,1,member\nodin,2,member",
    );
    expect(result.issues.map((issue) => issue.line)).toEqual([2, 3, 4, 6]);
    expect(result.issues[3]?.message).toContain("already on line 5");
  });

  it("requires the main columns", () => {
    expect(parseMembersCsv("name,group\nThor,1").issues[0]?.line).toBe(1);
  });

  it("round-trips an export, including formula-looking names", () => {
    const csv = membersToCsv([
      { inGameName: "=SUM(1)", battlegroup: 1, role: "member" },
      { inGameName: 'Quote, "Q"', battlegroup: 2, role: "officer" },
    ]);
    expect(csv).toContain("'=SUM(1)");
    const result = parseMembersCsv(csv);
    expect(result.issues).toEqual([]);
    expect(result.members.map((m) => m.inGameName)).toEqual(["=SUM(1)", 'Quote, "Q"']);
  });
});

describe("checkImportLimits", () => {
  const group = (battlegroup: number, count: number) =>
    Array.from({ length: count }, () => ({ battlegroup }));

  it("accepts members that fit", () => {
    expect(checkImportLimits(group(1, 5), group(1, 5))).toEqual([]);
  });

  it("reports a full group and a full alliance", () => {
    expect(checkImportLimits(group(1, 8), group(1, 3))).toHaveLength(1);
    const problems = checkImportLimits(
      [...group(1, 10), ...group(2, 10), ...group(3, 9)],
      group(3, 2),
    );
    expect(problems).toHaveLength(2);
  });
});
