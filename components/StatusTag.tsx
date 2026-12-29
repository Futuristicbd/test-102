import type { Campaign } from "@/lib/campaigns";
import { getT } from "@/lib/lang";

export async function StatusTag({ c }: { c: Pick<Campaign, "status" | "expires_at"> }) {
  const t = await getT();
  const ended = c.status === "published" && c.expires_at && c.expires_at < new Date();
  const label = ended
    ? t("সময় শেষ", "Ended")
    : {
        published: t("চলছে", "Live"),
        pending: t("অনুমোদনের অপেক্ষায়", "Waiting for review"),
        paused: t("সাময়িক বন্ধ", "Paused"),
        rejected: t("অনুমোদন হয়নি", "Not approved"),
        hidden: t("সরিয়ে দেওয়া হয়েছে", "Taken down"),
      }[c.status];
  return <span className={`tag ${ended ? "paused" : c.status}`}>{label}</span>;
}
