import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type DB = ReturnType<typeof drizzle<typeof schema>>;
let _db: DB | null = null;

// DATABASE_URL=postgres://... (Neon) in production.
// DATABASE_URL=pglite:./.pglite runs an embedded Postgres for local testing with no account.
export function db(): DB {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (url.startsWith("pglite:")) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PGlite } = require("@electric-sql/pglite");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { drizzle: drizzlePglite } = require("drizzle-orm/pglite");
    _db = drizzlePglite(new PGlite(url.slice("pglite:".length)), { schema }) as unknown as DB;
  } else {
    _db = drizzle(neon(url), { schema });
  }
  return _db;
}

export * from "./schema";
