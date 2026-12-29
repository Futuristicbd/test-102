import { ApiError, audit, body, requireUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password.mjs";

export const POST = route(async (req) => {
  const me = await requireUser(true);
  const b = await body(req);
  const username = String(b.username ?? "").trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new ApiError(400, "username");
  const password = String(b.password ?? "");
  if (password.length < 8 || password.length > 200) throw new ApiError(400, "weakPassword");
  const [u] = await db()`
    insert into users (username, password_hash, role, display_name)
    values (${username}, ${await hashPassword(password)}, 'admin', ${String(b.displayName ?? "").trim().slice(0, 100)})
    on conflict (username) do nothing returning id`;
  if (!u) throw new ApiError(409, "usernameTaken");
  await audit(me, "admin.create", username);
  return { id: u.id };
});
