import postgres from "postgres";
import { databaseUrl } from "./db-url.mjs";

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __sql?: Sql };

/** Lazy, so that `next build` works before a database is connected. */
export function db(): Sql {
  if (!g.__sql) {
    const url = databaseUrl();
    if (!url) throw new Error("DATABASE_URL is not set");
    g.__sql = postgres(url, { max: 5, idle_timeout: 20, prepare: false });
  }
  return g.__sql;
}
