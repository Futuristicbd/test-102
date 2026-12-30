import { randomInt } from "node:crypto";
import { cache } from "react";
import type { TransactionSql } from "postgres";
import { ApiError } from "./api";
import { currentUser, isSuper, limitsFor, sha256, type User } from "./auth";
import { COLORS, DEFAULT_COLOR } from "./colors";
import { db } from "./db";
import type { Limits } from "./settings";
import { deleteImages } from "./storage";

export type Status = "published" | "pending" | "paused" | "rejected" | "hidden";
export type Campaign = {
  id: string;
  slug: string;
  title: string;
  description: string;
  organizer: string;
  color: string;
  captions: string[];
  owner_id: string | null;
  status: Status;
  review_note: string;
  listed: boolean;
  featured: boolean;
  expires_at: Date | null;
  views: number;
  downloads: number;
  created_at: Date;
  frames: string[];
  /** For each frame: is it portrait (4:5)? Otherwise it's square. */
  tall: boolean[];
  owner: string | null;
};
/** What the edit form needs, safe to send to the browser. */
export type Editable = Omit<Campaign, "expires_at" | "created_at" | "owner_id" | "owner"> & { endsOn: string };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

const columns = () => db()`
  c.id, c.slug, c.title, c.description, c.organizer, c.color, c.captions, c.owner_id, c.status, c.review_note,
  c.listed, c.featured, c.expires_at, c.views, c.downloads, c.created_at, u.username as owner,
  coalesce((select array_agg(f.id::text order by f.sort) from frames f where f.campaign_id = c.id), '{}') as frames,
  coalesce((select array_agg(f.height > f.width order by f.sort) from frames f where f.campaign_id = c.id), '{}') as tall`;

/** What the public may see. Disabling an admin hides their campaigns too. */
const visible = () => db()`
  c.status = 'published' and (c.expires_at is null or c.expires_at > now()) and (c.owner_id is null or u.is_active)`;

async function one(where: ReturnType<typeof visible>) {
  const [c] = await db()<Campaign[]>`
    select ${columns()} from campaigns c left join users u on u.id = c.owner_id where ${where}`;
  return c ?? null;
}

export const bySlug = cache((slug: string) => one(db()`c.slug = ${slug} and ${visible()}`));
export const byManageKey = (key: string) => one(db()`c.manage_hash = ${sha256(key)}`);
export const byId = async (id: string) => (isUuid(id) ? one(db()`c.id = ${id}`) : null);

export async function listPublic(q = "", page = 1, size = 24) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await db()<Campaign[]>`
    select ${columns()} from campaigns c left join users u on u.id = c.owner_id
    where ${visible()} and c.listed and (c.title ilike ${like} or c.organizer ilike ${like})
    order by c.featured desc, c.created_at desc limit ${size + 1} offset ${(page - 1) * size}`;
  return { rows: rows.slice(0, size), more: rows.length > size };
}

export async function listAll(f: { ownerId?: string; status?: string; q?: string; page?: number }) {
  const sql = db();
  const size = 50;
  const like = `%${(f.q ?? "").replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await sql<(Campaign & { reports: number })[]>`
    select ${columns()}, (select count(*)::int from reports r where r.campaign_id = c.id and not r.resolved) as reports
    from campaigns c left join users u on u.id = c.owner_id
    where (c.title ilike ${like} or c.slug ilike ${like})
      ${f.ownerId ? sql`and c.owner_id = ${f.ownerId}` : sql``}
      ${f.status === "reported" ? sql`and exists (select 1 from reports r where r.campaign_id = c.id and not r.resolved)`
        : f.status ? sql`and c.status = ${f.status}` : sql``}
    order by c.created_at desc limit ${size + 1} offset ${((f.page ?? 1) - 1) * size}`;
  return { rows: rows.slice(0, size), more: rows.length > size };
}

export async function lastWeek(id: string) {
  const [r] = await db()<{ views: number; downloads: number }[]>`
    select coalesce(sum(views), 0)::int as views, coalesce(sum(downloads), 0)::int as downloads
    from stats_daily where campaign_id = ${id} and day > current_date - 7`;
  return r;
}

export function toEditable(c: Campaign): Editable {
  const { expires_at, created_at, owner_id, owner, ...rest } = c;
  return { ...rest, endsOn: expires_at ? expires_at.toISOString().slice(0, 10) : "" };
}

/** Loads a campaign the caller may manage: its owner, a super admin, or whoever holds its manage key. */
export async function authorize(req: Request, id: string) {
  const c = await byId(id);
  if (!c) throw new ApiError(404, "notFound");
  const session = await currentUser();
  const user = session && !session.must_change_pw ? session : null;
  if (user && (isSuper(user) || c.owner_id === user.id)) return { c, user };
  const key = req.headers.get("x-manage-key");
  if (key && (await byManageKey(key))?.id === c.id) return { c, user: null };
  throw new ApiError(404, "notFound");
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function parse(b: Record<string, unknown>, limits: Limits) {
  const title = text(b.title, 101);
  if (title.length < 2 || title.length > 100) throw new ApiError(400, "title");
  const captions = (Array.isArray(b.captions) ? b.captions : []).map((c) => text(c, 2000)).filter(Boolean);
  if (captions.length > limits.maxCaptions) throw new ApiError(400, "maxCaptions", { max: limits.maxCaptions });
  const frames = [...new Set((Array.isArray(b.frames) ? b.frames : []).filter(isUuid))];
  if (!frames.length) throw new ApiError(400, "noFrames");
  if (frames.length > limits.maxFrames) throw new ApiError(400, "maxFrames", { max: limits.maxFrames });

  // The last day counts in full, in Bangladesh time.
  const ends = /^\d{4}-\d\d-\d\d$/.test(String(b.endsOn)) ? new Date(`${b.endsOn}T23:59:59+06:00`) : null;
  if (ends && isNaN(+ends)) throw new ApiError(400, "invalid");
  return {
    fields: {
      title,
      description: text(b.description, 2000),
      organizer: text(b.organizer, 100),
      color: String(b.color) in COLORS ? String(b.color) : DEFAULT_COLOR,
      listed: b.listed !== false,
    },
    captions,
    frames,
    ends,
  };
}

/** The latest end date the limits allow, counted from when the campaign was created. */
function capExpiry(ends: Date | null, limits: Limits, from: Date) {
  if (!limits.expiryDays) return ends;
  const cap = new Date(+from + limits.expiryDays * 86_400_000);
  return ends && ends < cap ? ends : cap;
}

function parseSlug(b: Record<string, unknown>, limits: Limits) {
  const slug = text(b.slug, 80).toLowerCase();
  if (!slug || !limits.canCustomSlug) return null;
  if (!/^[a-z0-9]([a-z0-9-]{1,58})[a-z0-9]$/.test(slug)) throw new ApiError(400, "slugFormat");
  return slug;
}

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const code = (n: number) => Array.from({ length: n }, () => LETTERS[randomInt(LETTERS.length)]).join("");
/** Bangla titles have no ASCII letters, so those campaigns get a short code instead. */
function autoSlug(title: string) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return base.length >= 3 ? `${base.replace(/-+$/, "")}-${code(4)}` : code(7);
}

const slugTaken = (e: unknown): never => {
  if ((e as { code?: string }).code === "23505") throw new ApiError(409, "slugTaken");
  throw e;
};

/** Makes `ids` the campaign's frames, in that order. Returns the files that are no longer used. */
async function setFrames(tx: TransactionSql, campaignId: string, ids: string[]): Promise<string[]> {
  const gone = await tx`
    delete from frames where campaign_id = ${campaignId} and id <> all(${ids}::uuid[]) returning path, thumb_path`;
  for (const [sort, id] of ids.entries()) {
    const r = await tx`
      update frames set campaign_id = ${campaignId}, sort = ${sort}
      where id = ${id} and (campaign_id is null or campaign_id = ${campaignId})`;
    if (!r.count) throw new ApiError(400, "invalid");
  }
  return gone.flatMap((f) => [f.path, f.thumb_path]);
}

async function checkStorage(tx: TransactionSql, user: Pick<User, "id"> | null, limits: Limits) {
  if (!user) return;
  const [{ total }] = await tx`
    select coalesce(sum(f.bytes), 0)::float8 as total
    from frames f join campaigns c on c.id = f.campaign_id where c.owner_id = ${user.id}`;
  if (total > limits.storageMB * 1024 * 1024) throw new ApiError(400, "storage");
}

export async function createCampaign(
  b: Record<string, unknown>,
  user: User | null,
  opts: { manageHash: string | null; ip: string; beforeSave: () => Promise<void> },
) {
  const limits = await limitsFor(user);
  if (!limits.canCreate) throw new ApiError(403, user ? "forbidden" : "closed");
  const p = parse(b, limits);
  const custom = parseSlug(b, limits);
  await opts.beforeSave();
  const slug = custom ?? autoSlug(p.fields.title);
  return db()
    .begin(async (tx) => {
      if (user) {
        // Lock the owner's row so two requests at once can't both slip under the limit.
        await tx`select 1 from users where id = ${user.id} for update`;
        const [{ n }] = await tx`select count(*)::int as n from campaigns where owner_id = ${user.id}`;
        if (n >= limits.maxCampaigns) throw new ApiError(400, "maxCampaigns");
      }
      const row = {
        ...p.fields,
        slug,
        owner_id: user?.id ?? null,
        manage_hash: opts.manageHash,
        creator_ip: opts.ip,
        status: limits.requireApproval ? "pending" : "published",
        expires_at: capExpiry(p.ends, limits, new Date()),
      };
      const [c] = await tx`insert into campaigns ${tx(row)} returning id, slug, status`;
      await tx`update campaigns set captions = ${tx.json(p.captions)} where id = ${c.id}`;
      await setFrames(tx, c.id, p.frames);
      await checkStorage(tx, user, limits);
      return c as unknown as { id: string; slug: string; status: Status };
    })
    .catch(slugTaken);
}

export async function updateCampaign(c: Campaign, b: Record<string, unknown>, user: User | null) {
  const bySuper = isSuper(user);
  // Whoever edits, the owner's limits decide what the campaign may contain.
  const [owner] = c.owner_id ? await db()<User[]>`select id, role, overrides from users where id = ${c.owner_id}` : [];
  const limits = await limitsFor(bySuper ? user : (owner ?? null));
  if (!limits.canEdit) throw new ApiError(403, "forbidden");
  const p = parse(b, limits);
  const slug = parseSlug(b, limits) ?? c.slug;
  // Otherwise an approved campaign could be swapped for something else without another look.
  const recheck = limits.requireApproval && (c.status === "published" || c.status === "paused" || c.status === "rejected");
  const unused = await db()
    .begin(async (tx) => {
      const row = {
        ...p.fields,
        slug,
        status: recheck ? "pending" : c.status,
        expires_at: bySuper ? p.ends : capExpiry(p.ends, limits, c.created_at),
        updated_at: new Date(),
      };
      await tx`update campaigns set ${tx(row)}, captions = ${tx.json(p.captions)} where id = ${c.id}`;
      const files = await setFrames(tx, c.id, p.frames);
      if (!bySuper) await checkStorage(tx, owner ?? null, limits);
      return files;
    })
    .catch(slugTaken);
  await deleteImages(unused);
  return { slug, status: recheck ? "pending" : c.status };
}

export async function deleteCampaigns(ids: string[]) {
  const files = await db()`select path, thumb_path from frames where campaign_id = any(${ids}::uuid[])`;
  await db()`delete from campaigns where id = any(${ids}::uuid[])`;
  await deleteImages(files.flatMap((f) => [f.path, f.thumb_path]));
}
