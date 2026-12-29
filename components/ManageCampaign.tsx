import { type Limits } from "@/lib/settings";
import { lastWeek, toEditable, type Campaign } from "@/lib/campaigns";
import { num } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";
import { CampaignForm } from "./CampaignForm";
import { ManageActions } from "./ManageActions";
import { SharePanel } from "./SharePanel";
import { StatusTag } from "./StatusTag";

/** One campaign's control room. Used by the private link and by staff. */
export async function ManageCampaign({ c, limits, manageKey, after, staff }: { c: Campaign; limits: Limits; manageKey?: string; after: string; staff: boolean }) {
  const [t, lang, week] = [await getT(), await getLang(), await lastWeek(c.id)];
  return (
    <main className="narrow">
      <header className="manage-head">
        <div>
          <h1>{c.title}</h1>
          <StatusTag c={c} />
        </div>
        <ManageActions id={c.id} status={c.status} manageKey={manageKey} canDelete={limits.canDelete} after={after} />
      </header>
      {c.review_note && <p className="note">{t("Admin-এর মন্তব্য: ", "Note from the admin: ")}{c.review_note}</p>}
      <dl className="stats">
        <div><dt>{t("ছবি ডাউনলোড", "Downloads")}</dt><dd>{num(c.downloads, lang)}</dd></div>
        <div><dt>{t("দেখেছেন", "Views")}</dt><dd>{num(c.views, lang)}</dd></div>
        <div><dt>{t("গত ৭ দিনে ডাউনলোড", "Downloads, last 7 days")}</dt><dd>{num(week.downloads, lang)}</dd></div>
      </dl>
      <SharePanel slug={c.slug} title={c.title} />
      {limits.canEdit && <CampaignForm initial={toEditable(c)} limits={limits} manageKey={manageKey} staff={staff} />}
    </main>
  );
}
