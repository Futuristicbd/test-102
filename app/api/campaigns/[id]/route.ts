import { ApiError, audit, body, route } from "@/lib/api";
import { isSuper, limitsFor } from "@/lib/auth";
import { authorize, deleteCampaigns, updateCampaign } from "@/lib/campaigns";
import { db } from "@/lib/db";

type P = { id: string };

export const PUT = route<P>(async (req, { id }) => {
  const { c, user } = await authorize(req, id);
  const saved = await updateCampaign(c, await body(req), user);
  if (user && c.owner_id !== user.id) await audit(user, "campaign.edit", c.slug);
  return saved;
});

/** Pause or resume. Campaigns under review or taken down can't be switched back on this way. */
export const PATCH = route<P>(async (req, { id }) => {
  const { c } = await authorize(req, id);
  const { paused } = await body(req);
  if (c.status !== "published" && c.status !== "paused") throw new ApiError(403, "forbidden");
  await db()`update campaigns set status = ${paused ? "paused" : "published"} where id = ${id}`;
});

export const DELETE = route<P>(async (req, { id }) => {
  const { c, user } = await authorize(req, id);
  if (user && !isSuper(user) && !(await limitsFor(user)).canDelete) throw new ApiError(403, "forbidden");
  await deleteCampaigns([id]);
  if (user) await audit(user, "campaign.delete", c.slug);
});
