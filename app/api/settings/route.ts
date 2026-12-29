import { audit, body, requireUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { cleanShape, DEFAULTS } from "@/lib/settings";

export const PUT = route(async (req) => {
  const me = await requireUser(true);
  const data = cleanShape(DEFAULTS, await body(req));
  if (!data.siteName) delete data.siteName;
  await db()`update settings set data = ${db().json(data)} where id = 1`;
  await audit(me, "settings.update");
});
