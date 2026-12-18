/**
 * Development mock data: a fictitious alliance with 30 members (3 battlegroups of 10; one admin
 * and one officer in battlegroup 1, one officer in each other battlegroup).
 *
 * Usage:
 *   pnpm --filter @mcoc/db db:mock:seed    create the mock alliance (refuses if an alliance exists)
 *   pnpm --filter @mcoc/db db:mock:clear   delete the mock alliance and its members, nothing else
 *   pnpm --filter @mcoc/db db:mock:reset   delete ALL alliances and members, then seed the mock
 *
 * Reads DATABASE_URL (or the root .env). Meant for local and develop branches: it refuses to run on
 * a host listed in MOCK_PROTECTED_HOSTS (comma separated), and never touches other alliances.
 */
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const MOCK_NAME = "Mock Alliance (dev)";
const command = process.argv[2];
const everything = process.argv.includes("--all");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}
if (command !== "seed" && command !== "clear") {
  console.error("Usage: mock-alliance.ts seed|clear");
  process.exit(1);
}

const host = new URL(url).host;
const protectedHosts = (process.env.MOCK_PROTECTED_HOSTS ?? "").split(",").filter(Boolean);
if (protectedHosts.includes(host)) {
  console.error(`Refusing to run on protected host ${host}.`);
  process.exit(1);
}

const sql = neon(url);
console.warn(`${command === "seed" ? "Seeding" : "Clearing"} the mock alliance on ${host} ...`);

if (command === "clear") {
  const removed = everything
    ? await sql`delete from alliances returning id`
    : await sql`delete from alliances where name = ${MOCK_NAME} returning id`;
  console.warn(
    removed.length
      ? `${removed.length} alliance(s) removed with their members.`
      : "No alliance found to remove.",
  );
} else {
  const [created] = await sql`
    insert into alliances (name)
    select ${MOCK_NAME} where not exists (select 1 from alliances)
    returning id`;
  if (!created) {
    console.error(
      "An alliance already exists: run db:mock:clear first, or db:mock:reset to wipe everything.",
    );
    process.exit(1);
  }
  const names = [
    ["Aegis", "Blaze", "Cinder", "Drift", "Ember", "Flux", "Gale", "Hex", "Ion", "Jolt"],
    ["Kestrel", "Lynx", "Mirage", "Nova", "Onyx", "Pulse", "Quill", "Rune", "Sable", "Talon"],
    ["Umbra", "Vortex", "Wraith", "Xenon", "Yonder", "Zephyr", "Argo", "Boreal", "Cobalt", "Dusk"],
  ];
  for (const [index, group] of names.entries()) {
    const battlegroup = index + 1;
    for (const [position, name] of group.entries()) {
      // Position 0 is admin in BG1, officer elsewhere; position 1 of BG1 is an officer too.
      const role =
        position === 0
          ? battlegroup === 1
            ? "admin"
            : "officer"
          : battlegroup === 1 && position === 1
            ? "officer"
            : "member";
      await sql`
        insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
        values (${created.id}, ${name}, ${`${name.toLowerCase()}_tg`}, ${battlegroup}::smallint, ${role}::member_role)`;
    }
  }
  console.warn("Mock alliance created with 30 members.");
}
