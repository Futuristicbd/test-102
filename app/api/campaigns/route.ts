import { ApiError, body, ipHash, rateLimit, route } from "@/lib/api";
import { currentUser, newToken, sha256 } from "@/lib/auth";
import { createCampaign } from "@/lib/campaigns";
import { getSettings } from "@/lib/settings";

export const POST = route(async (req) => {
  const user = await currentUser();
  if (user?.must_change_pw) throw new ApiError(403, "forbidden");
  const settings = await getSettings();
  if (settings.maintenance && !user) throw new ApiError(403, "closed");

  // Without an account, this secret link is how the creator comes back. We keep only its hash.
  const manageKey = user ? null : newToken();
  const ip = ipHash(req);
  const c = await createCampaign(await body(req), user, {
    manageHash: manageKey && sha256(manageKey),
    ip,
    beforeSave: async () => {
      if (!user) await rateLimit(`create:${ip}`, settings.publicPerDay, 1440);
    },
  });
  return { ...c, manageKey };
});
