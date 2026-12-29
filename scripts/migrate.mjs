// Applies migrations/*.sql once each, then creates the first super admin. Runs on every build.
import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";
import { databaseUrl } from "../lib/db-url.mjs";
import { hashPassword } from "../lib/password.mjs";

const url = databaseUrl();
if (!url) {
  console.log("[migrate] No DATABASE_URL yet. The site will show its setup page until a database is connected.");
  process.exit(0);
}

const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
const dir = new URL("../migrations/", import.meta.url);
try {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(727001)`; // two builds may run at once
    await tx`create table if not exists migrations (name text primary key, applied_at timestamptz default now())`;
    const done = new Set((await tx`select name from migrations`).map((r) => r.name));
    for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await tx.unsafe(await readFile(new URL(name, dir), "utf8"));
      await tx`insert into migrations (name) values (${name})`;
      console.log(`[migrate] applied ${name}`);
    }

    const { SUPERADMIN_USERNAME: username, SUPERADMIN_PASSWORD: password } = process.env;
    const [existing] = await tx`select 1 from users where role = 'super_admin' limit 1`;
    if (!existing && username && password) {
      await tx`insert into users (username, password_hash, role, display_name)
               values (${username.toLowerCase()}, ${await hashPassword(password)}, 'super_admin', 'Super Admin')`;
      console.log(`[migrate] created super admin "${username.toLowerCase()}"`);
    }
  });
  console.log("[migrate] database is up to date");
} finally {
  await sql.end();
}
