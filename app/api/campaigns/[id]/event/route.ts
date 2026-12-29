import { ApiError, body, ipHash, rateLimit, route } from "@/lib/api";
import { isUuid } from "@/lib/campaigns";
import { db } from "@/lib/db";

/** Counts a view or a download. Repeats from one visitor are ignored for a while. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const { type } = await body(req);
  if (!isUuid(id) || (type !== "view" && type !== "download")) throw new ApiError(400, "invalid");
  try {
    await rateLimit(`${type}:${id}:${ipHash(req)}`, type === "view" ? 1 : 10, 60);
  } catch {
    return;
  }
  const [v, d] = type === "view" ? [1, 0] : [0, 1];
  const r = await db()`
    update campaigns set views = views + ${v}, downloads = downloads + ${d} where id = ${id} and status = 'published'`;
  if (!r.count) return;
  await db()`
    insert into stats_daily as s (campaign_id, views, downloads) values (${id}, ${v}, ${d})
    on conflict (campaign_id, day) do update
    set views = s.views + excluded.views, downloads = s.downloads + excluded.downloads`;
});
