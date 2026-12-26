/**
 * Preload that lets the app, the migrations and the importers, which all speak Neon's HTTP
 * protocol, run against an ordinary Postgres on this machine. For tests only: it does nothing
 * unless DATABASE_URL points to a host ending in `.local.test`.
 *
 * Usage: NODE_OPTIONS="--import <absolute path of this file>"
 *        DATABASE_URL=postgresql://user:password@db.local.test:5432/name
 * The queries go to localhost, with the user, password, port and database of the URL.
 */
import pg from "pg";

const isLocal = (url) => URL.canParse(url ?? "") && new URL(url).hostname.endsWith(".local.test");

if (isLocal(process.env.DATABASE_URL)) {
  const realFetch = globalThis.fetch;
  const pools = new Map();
  // Every value stays text: the Neon driver parses it itself.
  const types = { getTypeParser: () => (value) => value };

  const poolFor = (connectionString) => {
    if (!pools.has(connectionString)) {
      const url = new URL(connectionString);
      pools.set(
        connectionString,
        new pg.Pool({
          host: "localhost",
          port: Number(url.port || 5432),
          user: decodeURIComponent(url.username),
          password: decodeURIComponent(url.password),
          database: url.pathname.slice(1),
          max: 8,
          allowExitOnIdle: true,
        }),
      );
    }
    return pools.get(connectionString);
  };

  const run = async (client, { query, params }, arrayMode) => {
    const result = await client.query({ text: query, values: params, rowMode: "array", types });
    const fields = result.fields.map(({ name, dataTypeID }) => ({ name, dataTypeID }));
    const rows = arrayMode
      ? result.rows
      : result.rows.map((row) =>
          Object.fromEntries(row.map((value, i) => [fields[i].name, value])),
        );
    const { rowCount, command } = result;
    return { fields, rows, rowCount, command, rowAsArray: arrayMode };
  };

  globalThis.fetch = async function (input, init) {
    const headers = new Headers(init?.headers);
    const connectionString = headers.get("neon-connection-string");
    if (!isLocal(connectionString)) return realFetch.call(this, input, init);

    const arrayMode = headers.get("neon-array-mode") === "true";
    const body = JSON.parse(init.body);
    const client = await poolFor(connectionString).connect();
    try {
      if (!body.queries) return Response.json(await run(client, body, arrayMode));
      const results = [];
      await client.query("begin");
      for (const query of body.queries) results.push(await run(client, query, arrayMode));
      await client.query("commit");
      return Response.json({ results });
    } catch (error) {
      await client.query("rollback").catch(() => {});
      const { message, code, detail, constraint } = error;
      return Response.json({ message, code, detail, constraint }, { status: 400 });
    } finally {
      client.release();
    }
  };
}
