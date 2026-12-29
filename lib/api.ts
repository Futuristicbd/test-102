import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { currentUser, isSuper, type User } from "./auth";
import { db } from "./db";

/** `code` is a key of the error texts in lib/i18n.ts, so the browser can show it in the visitor's language. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, public info: Record<string, unknown> = {}) {
    super(code);
  }
}

type Ctx<P> = { params: Promise<P> };

export function route<P = Record<string, never>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      // Browsers send Origin on every non-GET request, so this blocks cross-site form posts.
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host")) {
        throw new ApiError(403, "forbidden");
      }
      return NextResponse.json((await fn(req, await ctx.params)) ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.code, ...e.info }, { status: e.status });
      console.error(req.method, new URL(req.url).pathname.replace(/^\/manage\/.*/, "/manage"), e);
      return NextResponse.json({ error: "server" }, { status: 500 });
    }
  };
}

export async function body(req: Request): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") throw new ApiError(400, "invalid");
  return data;
}

export async function requireUser(superOnly = false): Promise<User> {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "login");
  if (user.must_change_pw || (superOnly && !isSuper(user))) throw new ApiError(403, "forbidden");
  return user;
}

/** We never store raw IP addresses, only a keyed hash. */
export function ipHash(req: Request) {
  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHmac("sha256", process.env.APP_SECRET || "dev").update(ip).digest("hex").slice(0, 32);
}

/** Counts one use of `key` and fails once more than `max` happen within the window. */
export async function rateLimit(key: string, max: number, minutes: number) {
  const window = `${minutes} minutes`;
  const [row] = await db()`
    insert into rate_limits as r (key, count) values (${key}, 1)
    on conflict (key) do update set
      count = case when r.window_start < now() - ${window}::interval then 1 else r.count + 1 end,
      window_start = case when r.window_start < now() - ${window}::interval then now() else r.window_start end
    returning count`;
  if (row.count > max) throw new ApiError(429, "tooMany");
}

export async function audit(user: User, action: string, target = "") {
  await db()`insert into audit_log (actor, action, target) values (${user.username}, ${action}, ${target})`;
}
