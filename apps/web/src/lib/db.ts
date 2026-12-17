import "server-only";

import { createDatabase, type Database } from "@mcoc/db";

import { serverEnv } from "./env";

let database: Database | undefined;

/** Shared database client for server code. */
export function db(): Database {
  database ??= createDatabase(serverEnv().DATABASE_URL);
  return database;
}
