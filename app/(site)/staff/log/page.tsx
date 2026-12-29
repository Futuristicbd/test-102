import { staffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang, getT } from "@/lib/lang";

export default async function Log() {
  await staffPage(true);
  const [t, lang] = [await getT(), await getLang()];
  const names: Record<string, string> = {
    "campaign.edit": t("ক্যাম্পেইন এডিট", "Edited campaign"),
    "campaign.delete": t("ক্যাম্পেইন মুছেছেন", "Deleted campaign"),
    "campaign.published": t("ক্যাম্পেইন অনুমোদন", "Approved campaign"),
    "campaign.rejected": t("ক্যাম্পেইন ফিরিয়েছেন", "Rejected campaign"),
    "campaign.hidden": t("ক্যাম্পেইন সরিয়েছেন", "Took down campaign"),
    "campaign.feature": t("সবার আগে দেখানো চালু", "Featured campaign"),
    "campaign.unfeature": t("সবার আগে দেখানো বন্ধ", "Unfeatured campaign"),
    "admin.create": t("Admin যোগ", "Added admin"),
    "admin.password": t("পাসওয়ার্ড রিসেট", "Reset password"),
    "admin.enable": t("Admin চালু", "Enabled admin"),
    "admin.disable": t("Admin বন্ধ", "Disabled admin"),
    "admin.limits": t("Admin-এর সীমা বদল", "Changed admin limits"),
    "admin.delete": t("Admin মুছেছেন", "Deleted admin"),
    "settings.update": t("সেটিংস বদল", "Changed settings"),
  };
  const rows = await db()`select id, actor, action, target, created_at from audit_log order by id desc limit 200`;
  const when = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
  return (
    <main className="wide">
      <h1>{t("কাজের লগ", "Activity log")}</h1>
      {!rows.length && <p>{t("এখনো কিছু নেই।", "Nothing yet.")}</p>}
      <ul className="rows">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="grow"><strong>{names[r.action] ?? r.action}</strong><span className="hint">{r.target}</span></div>
            <span className="hint">@{r.actor}</span>
            <span className="hint">{when.format(r.created_at)}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
