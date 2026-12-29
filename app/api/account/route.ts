import { ApiError, body, rateLimit, route } from "@/lib/api";
import { currentUser, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password.mjs";

/** Change your own password. Signs out every other device. */
export const POST = route(async (req) => {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "login");
  await rateLimit(`password:${user.id}`, 10, 15);
  const b = await body(req);
  const next = String(b.next ?? "");
  if (next.length < 8 || next.length > 200) throw new ApiError(400, "weakPassword");
  const [row] = await db()`select password_hash from users where id = ${user.id}`;
  if (!(await checkPassword(String(b.current ?? ""), row.password_hash))) throw new ApiError(400, "badPassword");
  await db()`update users set password_hash = ${await hashPassword(next)}, must_change_pw = false where id = ${user.id}`;
  await db()`delete from sessions where user_id = ${user.id}`;
  await startSession(user.id);
});
