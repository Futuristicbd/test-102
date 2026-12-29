import { ApiError, audit, body, requireUser, route } from "@/lib/api";
import { deleteCampaigns, isUuid } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password.mjs";
import { cleanShape, DEFAULTS } from "@/lib/settings";

type P = { id: string };

/** Super admins can't be edited here, so nobody can lock the last one out. */
async function target(id: string) {
  const [u] = isUuid(id) ? await db()`select id, username from users where id = ${id} and role = 'admin'` : [];
  if (!u) throw new ApiError(404, "notFound");
  return u;
}

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(true);
  const u = await target(id);
  const b = await body(req);
  const sql = db();
  if (b.password !== undefined) {
    const password = String(b.password);
    if (password.length < 8 || password.length > 200) throw new ApiError(400, "weakPassword");
    await sql`update users set password_hash = ${await hashPassword(password)}, must_change_pw = true where id = ${id}`;
    await sql`delete from sessions where user_id = ${id}`;
    await audit(me, "admin.password", u.username);
  }
  if (typeof b.isActive === "boolean") {
    await sql`update users set is_active = ${b.isActive} where id = ${id}`;
    if (!b.isActive) await sql`delete from sessions where user_id = ${id}`;
    await audit(me, b.isActive ? "admin.enable" : "admin.disable", u.username);
  }
  if (b.overrides !== undefined) {
    const overrides = cleanShape(DEFAULTS.adminLimits, b.overrides);
    await sql`
      update users set overrides = ${sql.json(overrides)}, display_name = ${String(b.displayName ?? "").trim().slice(0, 100)},
      note = ${String(b.note ?? "").trim().slice(0, 500)} where id = ${id}`;
    await audit(me, "admin.limits", u.username);
  }
});

export const DELETE = route<P>(async (_req, { id }) => {
  const me = await requireUser(true);
  const u = await target(id);
  const rows = await db()`select id from campaigns where owner_id = ${id}`;
  await deleteCampaigns(rows.map((r) => r.id));
  await db()`delete from users where id = ${id}`;
  await audit(me, "admin.delete", u.username);
});
