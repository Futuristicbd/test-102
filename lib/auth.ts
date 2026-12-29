import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { getSettings, type Limits } from "./settings";

const COOKIE = "session";
const DAYS = 30;

export type User = {
  id: string;
  username: string;
  role: "super_admin" | "admin";
  display_name: string;
  must_change_pw: boolean;
  overrides: Partial<Limits>;
};

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(24).toString("base64url");
export const isSuper = (u: User | null) => u?.role === "super_admin";

export async function startSession(userId: string) {
  const token = newToken();
  await db()`insert into sessions (token_hash, user_id, expires_at)
             values (${sha256(token)}, ${userId}, now() + ${`${DAYS} days`}::interval)`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES,
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db()`delete from sessions where token_hash = ${sha256(token)}`;
  jar.delete(COOKIE);
}

/** Looked up in the database on every request, so disabling an admin takes effect at once. */
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await db()<User[]>`
    select u.id, u.username, u.role, u.display_name, u.must_change_pw, u.overrides
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now() and u.is_active`;
  return u ?? null;
});

/** For pages. API routes use requireUser in lib/api.ts. */
export async function staffPage(superOnly = false): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.must_change_pw) redirect("/staff/account");
  if (superOnly && !isSuper(user)) redirect("/staff");
  return user;
}

/** Super admins have no limits, admins get the defaults plus their own overrides, null is the public. */
export async function limitsFor(user: Pick<User, "role" | "overrides"> | null): Promise<Limits> {
  const s = await getSettings();
  if (!user) {
    return {
      maxCampaigns: 1e6, maxFrames: s.publicMaxFrames, maxCaptions: s.publicMaxCaptions, storageMB: 1e6,
      expiryDays: s.publicExpiryDays, canCreate: s.openCreation, canEdit: true, canDelete: true,
      canCustomSlug: true, requireApproval: s.publicReview,
    };
  }
  if (user.role === "super_admin") {
    return {
      maxCampaigns: 1e6, maxFrames: 50, maxCaptions: 50, storageMB: 1e6, expiryDays: 0,
      canCreate: true, canEdit: true, canDelete: true, canCustomSlug: true, requireApproval: false,
    };
  }
  return { ...s.adminLimits, ...user.overrides };
}
