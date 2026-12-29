import { currentUser, isSuper } from "@/lib/auth";
import { isUuid } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { readImage } from "@/lib/storage";

/** Served from our own origin, so the editor's canvas stays exportable. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const [f] = isUuid(id)
    ? await db()`select f.path, f.thumb_path, c.status, c.owner_id from frames f
                 left join campaigns c on c.id = f.campaign_id where f.id = ${id}`
    : [];
  if (!f) return new Response("Not found", { status: 404 });

  // Taken down by a super admin: only they can still see it.
  const blocked = f.status === "hidden" || f.status === "rejected";
  if (blocked) {
    const user = await currentUser();
    if (!user || !(isSuper(user) || user.id === f.owner_id)) return new Response("Not found", { status: 404 });
  }
  const data = await readImage(new URL(req.url).searchParams.has("thumb") ? f.thumb_path : f.path);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": f.status === "published" ? "public, max-age=86400, s-maxage=3600" : "private, no-store",
    },
  });
}
