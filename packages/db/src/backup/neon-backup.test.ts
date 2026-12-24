import { describe, expect, it } from "vitest";

import { backupBeforeRelease, backupName, expiredBackups } from "./neon-backup.ts";

const PRODUCTION = "br-production";
const NOW = new Date("2026-12-24T10:00:00.123Z");

const branch = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  parent_id: PRODUCTION,
  current_state: "ready",
  ...extra,
});
const old = (day: number, extra: object = {}) =>
  branch(`br-${day}`, `backup/pre-release-202612${day}T100000Z-abcdef0-r${day}`, extra);

const options = {
  apiKey: "secret-key",
  projectId: "project",
  branchId: PRODUCTION,
  databaseUrl: "postgresql://user:pass@ep-prod-pooler.aws.neon.tech/db",
  commitSha: "1234567890abcdef",
  runId: "42",
  now: () => NOW,
  sleep: () => Promise.resolve(),
  log: () => {},
};

/** Just enough of the Neon API, keeping the branches in memory. */
function neon(initial: ReturnType<typeof branch>[] = [], failing?: string) {
  const branches = [branch(PRODUCTION, "production", { default: true }), ...initial];
  const calls: string[] = [];
  const request = ((input: string, init: RequestInit) => {
    const path = input.replace("https://console.neon.tech/api/v2/projects/project", "");
    const method = init.method ?? "GET";
    calls.push(`${method} ${path}`);
    if (failing === method) return Promise.resolve(new Response("nope", { status: 422 }));
    const json = (body: unknown) => Promise.resolve(Response.json(body));
    if (path.endsWith("/endpoints"))
      return json({ endpoints: [{ host: "ep-prod.aws.neon.tech" }] });
    if (method === "POST") {
      const sent = JSON.parse(init.body as string) as { branch: { name: string } };
      const created = branch("br-new", sent.branch.name, { current_state: "init" });
      branches.push(created);
      return json({ branch: created });
    }
    if (method === "DELETE") return json({});
    if (path === "/branches") return json({ branches });
    return json({ branch: { ...branches.at(-1), current_state: "ready" } });
  }) as typeof fetch;
  return { fetch: request, calls };
}

describe("expiredBackups", () => {
  it("keeps the newest three and ignores every other branch", () => {
    const branches = [
      old(10),
      old(11),
      old(12),
      old(13),
      old(14),
      branch("br-dev", "develop"),
      branch("br-manual", "backup/pre-release-by-hand"),
    ];
    expect(expiredBackups(branches, PRODUCTION).map((b) => b.id)).toEqual(["br-11", "br-10"]);
  });

  it("never deletes a backup that is protected or has children", () => {
    const branches = [
      old(10, { protected: true }),
      old(11),
      branch("br-child", "investigation", { parent_id: "br-11" }),
      old(12),
      old(13),
      old(14),
    ];
    expect(expiredBackups(branches, PRODUCTION)).toEqual([]);
  });
});

describe("backupBeforeRelease", () => {
  it("creates a branch without compute, then rotates", async () => {
    const api = neon([old(10), old(11), old(12)]);
    const name = await backupBeforeRelease({ ...options, fetch: api.fetch });
    expect(name).toBe("backup/pre-release-20261224T100000Z-1234567-r42");
    expect(api.calls).toContain("DELETE /branches/br-10");
    expect(api.calls.filter((call) => call.startsWith("DELETE"))).toHaveLength(1);
  });

  it("reuses the backup of the same workflow run and deletes nothing", async () => {
    const first = backupName(new Date("2026-12-01T00:00:00Z"), "1234567", "42");
    const api = neon([branch("br-first", first), old(10), old(11), old(12)]);
    await expect(backupBeforeRelease({ ...options, fetch: api.fetch })).resolves.toBe(first);
    expect(api.calls.some((call) => /^(POST|DELETE)/.test(call))).toBe(false);
  });

  it("fails when the branch cannot be created", async () => {
    const api = neon([], "POST");
    await expect(backupBeforeRelease({ ...options, fetch: api.fetch })).rejects.toThrow("422");
  });

  it("succeeds when only the rotation fails", async () => {
    const api = neon([old(10), old(11), old(12)], "DELETE");
    await expect(backupBeforeRelease({ ...options, fetch: api.fetch })).resolves.toContain("r42");
  });

  it("refuses to back up a database other than the one being released", async () => {
    const api = neon();
    const databaseUrl = "postgresql://user:pass@ep-other.aws.neon.tech/db";
    await expect(
      backupBeforeRelease({ ...options, databaseUrl, fetch: api.fetch }),
    ).rejects.toThrow("wrong database");
    expect(api.calls.some((call) => call.startsWith("POST"))).toBe(false);
  });
});
