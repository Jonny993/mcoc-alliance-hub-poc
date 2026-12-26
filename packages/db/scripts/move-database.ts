/**
 * One-off copy of every row from one Neon database to another one that already has the same
 * migrations. The source is only read. The target is emptied and filled in one transaction,
 * then both are compared table by table. Prints table names and counts, never row data.
 *
 * Usage (from the repository root):
 *   SOURCE_DATABASE_URL=... TARGET_DATABASE_URL=... node packages/db/scripts/move-database.ts
 * Add --replace to run again on a target that already holds accounts.
 */
import { neon } from "@neondatabase/serverless";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value || !URL.canParse(value)) {
    console.error(`${name} is missing or is not a connection string.`);
    process.exit(1);
  }
  return value;
}

const sourceUrl = required("SOURCE_DATABASE_URL");
const targetUrl = required("TARGET_DATABASE_URL");
const endpoint = (url: string) => new URL(url).host.replace("-pooler.", ".");
if (endpoint(sourceUrl) === endpoint(targetUrl)) {
  console.error("Source and target are the same database: nothing done.");
  process.exit(1);
}

const source = neon(sourceUrl);
const target = neon(targetUrl);
type Sql = typeof source;
const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

async function shape(sql: Sql) {
  const columns = (await sql.query(
    `select c.table_name, c.column_name, c.udt_name, c.is_generated
       from information_schema.columns c
       join information_schema.tables t using (table_schema, table_name)
      where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
      order by c.table_name, c.column_name`,
  )) as { table_name: string; column_name: string; udt_name: string; is_generated: string }[];
  const [migrations] = (await sql.query(
    `select count(*)::int as n, max(created_at)::text as last from drizzle.__drizzle_migrations`,
  )) as { n: number; last: string }[];
  return { columns, migrations: migrations! };
}

/** Tables ordered so that a referenced table always comes before the one referencing it. */
async function insertOrder(tables: string[]) {
  const links = (await source.query(
    `select child.relname as child, parent.relname as parent
       from pg_constraint k
       join pg_class child on child.oid = k.conrelid
       join pg_class parent on parent.oid = k.confrelid
      where k.contype = 'f' and k.connamespace = 'public'::regnamespace`,
  )) as { child: string; parent: string }[];
  const ordered: string[] = [];
  while (ordered.length < tables.length) {
    const ready = tables.filter(
      (table) =>
        !ordered.includes(table) &&
        links.every((l) => l.child !== table || l.parent === table || ordered.includes(l.parent)),
    );
    if (ready.length === 0) throw new Error("Foreign keys form a cycle: nothing done.");
    ordered.push(...ready);
  }
  return ordered;
}

async function fingerprint(sql: Sql, tables: string[]) {
  const rows = await sql.transaction(
    tables.map((table) =>
      sql.query(
        `select count(*)::int as n,
                md5(coalesce(string_agg(md5(row_to_json(t)::text), ''
                    order by md5(row_to_json(t)::text)), '')) as hash
           from public.${quote(table)} t`,
      ),
    ),
    { isolationLevel: "RepeatableRead", readOnly: true },
  );
  return rows.map((r) => r[0] as { n: number; hash: string });
}

async function main() {
  const [from, to] = [await shape(source), await shape(target)];
  if (JSON.stringify(from) !== JSON.stringify(to)) {
    throw new Error(
      `The schemas differ (migrations: source ${from.migrations.n}, target ${to.migrations.n}): ` +
        "run db:migrate on the target from the same code first.",
    );
  }

  const tables = await insertOrder([...new Set(from.columns.map((c) => c.table_name))]);
  const [accounts] = (await source.query(`select count(*)::int as n from public.users`)) as {
    n: number;
  }[];
  if (accounts!.n === 0) throw new Error("The source has no accounts, wrong one? Nothing done.");
  if (tables.includes("users") && !process.argv.includes("--replace")) {
    const [row] = (await target.query(`select count(*)::int as n from public.users`)) as {
      n: number;
    }[];
    if (row!.n > 0) throw new Error("The target already has accounts: nothing done.");
  }

  // One snapshot for every table, so rows always match the rows they point to.
  const data = await source.transaction(
    tables.map((table) =>
      source.query(
        `select coalesce(json_agg(t), '[]')::text as rows from public.${quote(table)} t`,
      ),
    ),
    { isolationLevel: "RepeatableRead", readOnly: true },
  );
  const sequences = (await source.query(
    `select sequencename as name, last_value::text as value from pg_sequences
      where schemaname = 'public' and last_value is not null`,
  )) as { name: string; value: string }[];

  // Triggers would add rows of their own (war lineups) on top of the copied ones.
  const triggers = (on: "enable" | "disable") =>
    tables.map((t) => target.query(`alter table public.${quote(t)} ${on} trigger user`));

  await target.transaction([
    target.query(`truncate ${tables.map((t) => `public.${quote(t)}`).join(", ")}`),
    ...triggers("disable"),
    ...tables.map((table, index) => {
      const names = from.columns
        .filter((c) => c.table_name === table && c.is_generated !== "ALWAYS")
        .map((c) => quote(c.column_name))
        .join(", ");
      return target.query(
        `insert into public.${quote(table)} (${names}) overriding system value
         select ${names} from json_populate_recordset(null::public.${quote(table)}, $1::json)`,
        [(data[index]![0] as { rows: string }).rows],
      );
    }),
    ...sequences.map((s) =>
      target.query(`select setval($1::regclass, $2::bigint)`, [`public.${quote(s.name)}`, s.value]),
    ),
    ...triggers("enable"),
  ]);

  const [before, after] = [await fingerprint(source, tables), await fingerprint(target, tables)];
  let different = 0;
  tables.forEach((table, index) => {
    const same = before[index]!.hash === after[index]!.hash;
    if (!same) different += 1;
    console.warn(
      `${same ? "ok  " : "DIFF"} ${table}: ${before[index]!.n} rows, copied ${after[index]!.n}`,
    );
  });
  if (different > 0) {
    throw new Error(
      `${different} table(s) differ: someone wrote during the copy. Run again with --replace.`,
    );
  }
  console.warn(`Done: ${tables.length} tables are identical.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
