import Link from "next/link";
import { NewAdminForm } from "@/components/SuperForms";
import { staffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { date, num } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";

export default async function Admins() {
  await staffPage(true);
  const [t, lang] = [await getT(), await getLang()];
  const rows = await db()`
    select u.id, u.username, u.display_name, u.is_active, u.last_login_at,
      (select count(*)::int from campaigns c where c.owner_id = u.id) as campaigns
    from users u where role = 'admin' order by u.created_at desc`;
  return (
    <main className="wide">
      <h1>{t("Admin-রা", "Admins")}</h1>
      <NewAdminForm />
      {!rows.length && <p>{t("এখনো কোনো admin নেই।", "No admins yet.")}</p>}
      <ul className="rows">
        {rows.map((u) => (
          <li key={u.id}>
            <div className="grow">
              <Link href={`/staff/admins/${u.id}`}><strong>{u.display_name || u.username}</strong></Link>
              <span className="hint">@{u.username}</span>
            </div>
            <span className="hint">{t(`${num(u.campaigns, lang)} ক্যাম্পেইন`, `${num(u.campaigns, lang)} campaigns`)}</span>
            <span className="hint">{u.last_login_at ? date(u.last_login_at, lang) : t("এখনো লগইন করেননি", "Never logged in")}</span>
            <span className={`tag ${u.is_active ? "published" : "hidden"}`}>{u.is_active ? t("চালু", "Active") : t("বন্ধ", "Disabled")}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
