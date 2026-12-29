import { ApiError, body, ipHash, rateLimit, route } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password.mjs";

const decoy = hashPassword("decoy"); // keeps the timing the same when the username doesn't exist

export const POST = route(async (req) => {
  const b = await body(req);
  const username = String(b.username ?? "").trim().toLowerCase().slice(0, 60);
  const ip = ipHash(req);
  await rateLimit(`login-ip:${ip}`, 40, 15);
  await rateLimit(`login:${ip}:${username}`, 5, 15);
  const [u] = await db()`select id, password_hash, is_active, must_change_pw from users where username = ${username}`;
  const ok = await checkPassword(String(b.password ?? "").slice(0, 200), u?.password_hash ?? (await decoy));
  if (!u || !ok || !u.is_active) throw new ApiError(401, "badLogin");
  await startSession(u.id);
  await db()`update users set last_login_at = now() where id = ${u.id}`;
  await db()`delete from rate_limits where key = ${`login:${ip}:${username}`}`;
  return { mustChange: u.must_change_pw };
});
