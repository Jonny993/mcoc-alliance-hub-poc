# @mcoc/db

Database schema, migrations and client for the whole monorepo (Drizzle ORM + Neon serverless HTTP driver). See [ADR 0004](../../docs/adr/0004-postgresql-on-neon-with-drizzle.md) and the [database guide](../../docs/development/database.md).

```ts
import { checkDatabase, createDatabase, schema } from "@mcoc/db";

const db = createDatabase(); // reads DATABASE_URL
const rows = await db.select().from(schema.appMeta);
```

| Script                                             | Description                                  |
| -------------------------------------------------- | -------------------------------------------- |
| `pnpm --filter @mcoc/db db:generate --name <name>` | Generate a SQL migration from schema changes |
| `pnpm --filter @mcoc/db db:migrate`                | Apply pending migrations to `DATABASE_URL`   |
| `pnpm --filter @mcoc/db db:check`                  | Validate the migration history               |
| `pnpm --filter @mcoc/db db:studio`                 | Open Drizzle Studio                          |
