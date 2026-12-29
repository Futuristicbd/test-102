import { ApiError, audit, body, requireUser, route } from "@/lib/api";
import { byId } from "@/lib/campaigns";
import { db } from "@/lib/db";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(true);
  const c = await byId(id);
  if (!c) throw new ApiError(404, "notFound");
  const b = await body(req);
  if (typeof b.featured === "boolean") {
    await db()`update campaigns set featured = ${b.featured} where id = ${id}`;
    await audit(user, b.featured ? "campaign.feature" : "campaign.unfeature", c.slug);
  }
  if (b.status === "published" || b.status === "rejected" || b.status === "hidden") {
    await db()`
      update campaigns set status = ${b.status}, review_note = ${String(b.note ?? "").trim().slice(0, 500)} where id = ${id}`;
    await db()`update reports set resolved = true where campaign_id = ${id}`;
    await audit(user, `campaign.${b.status}`, c.slug);
  }
});
