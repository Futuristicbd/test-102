import { ApiError, body, ipHash, rateLimit, route } from "@/lib/api";
import { byId } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

const REASONS = ["offensive", "copyright", "scam", "other"];

export const POST = route<{ id: string }>(async (req, { id }) => {
  const b = await body(req);
  const ip = ipHash(req);
  if (!REASONS.includes(String(b.reason))) throw new ApiError(400, "invalid");
  await rateLimit(`report:${ip}`, 10, 60);
  const c = await byId(id);
  if (!c) throw new ApiError(404, "notFound");
  await db()`
    insert into reports (campaign_id, reason, detail, ip_hash)
    values (${id}, ${String(b.reason)}, ${String(b.detail ?? "").slice(0, 500)}, ${ip})
    on conflict (campaign_id, ip_hash) do nothing`;
  // Enough separate reports send it back to the review queue until a super admin looks.
  const { autoHideReports } = await getSettings();
  if (autoHideReports > 0) {
    await db()`
      update campaigns set status = 'pending' where id = ${id} and status = 'published'
      and (select count(*) from reports where campaign_id = ${id} and not resolved) >= ${autoHideReports}`;
  }
});
