import Link from "next/link";
import { ModerateButtons } from "@/components/SuperForms";
import { Pager, pageOf } from "@/components/Pager";
import { StatusTag } from "@/components/StatusTag";
import { staffPage } from "@/lib/auth";
import { listAll } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { num } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";

const FILTERS = ["", "pending", "reported", "published", "hidden"];

export default async function All({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await staffPage(true);
  const sp = await searchParams;
  const [t, lang, page] = [await getT(), await getLang(), pageOf(sp.page)];
  const status = FILTERS.includes(sp.status ?? "") ? (sp.status ?? "") : "";
  const q = String(sp.q ?? "").slice(0, 100);
  const { rows, more } = await listAll({ status, q, page });
  const reports = rows.length
    ? await db()`select campaign_id, reason, detail from reports where not resolved and campaign_id = any(${rows.map((r) => r.id)}::uuid[]) order by created_at desc limit 200`
    : [];
  const names: Record<string, string> = {
    "": t("সব", "All"),
    pending: t("অনুমোদনের অপেক্ষায়", "Waiting for review"),
    reported: t("রিপোর্ট হয়েছে", "Reported"),
    published: t("চলছে", "Live"),
    hidden: t("সরানো", "Taken down"),
  };
  const reasons: Record<string, string> = {
    offensive: t("আপত্তিকর", "Offensive"),
    copyright: t("অনুমতি ছাড়া ব্যবহার", "Used without permission"),
    scam: t("প্রতারণা", "Scam"),
    other: t("অন্য কিছু", "Something else"),
  };
  return (
    <main className="wide">
      <h1>{t("সব ক্যাম্পেইন", "All campaigns")}</h1>
      <div className="chips">
        {FILTERS.map((f) => (
          <Link key={f} className="chip" aria-current={f === status ? "true" : undefined} href={f ? `?status=${f}` : "?"}>{names[f]}</Link>
        ))}
      </div>
      <form className="search" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <input type="search" name="q" defaultValue={q} aria-label={t("নাম বা লিংক", "Name or link")} placeholder={t("নাম বা লিংক", "Name or link")} />
        <button className="btn">{t("খুঁজুন", "Search")}</button>
      </form>
      {!rows.length && <p>{t("এখানে কিছু নেই।", "Nothing here.")}</p>}
      <ul className="rows">
        {rows.map((c) => (
          <li key={c.id}>
            <img className="checker" src={`/api/frames/${c.frames[0]}?thumb`} alt="" width={56} height={56} />
            <div className="grow">
              <Link href={`/staff/campaigns/${c.id}`}><strong>{c.title}</strong></Link>
              <span className="hint">
                {c.owner ? `@${c.owner}` : t("সাধারণ ব্যবহারকারী", "Public")}, {t(`${num(c.downloads, lang)} ডাউনলোড`, `${num(c.downloads, lang)} downloads`)}
              </span>
              {reports.filter((r) => r.campaign_id === c.id).map((r, i) => (
                <span key={i} className="error">{reasons[r.reason]}{r.detail && `: ${r.detail}`}</span>
              ))}
            </div>
            <StatusTag c={c} />
            <ModerateButtons id={c.id} status={c.status} featured={c.featured} reported={c.reports > 0} />
          </li>
        ))}
      </ul>
      <Pager params={{ ...(status && { status }), ...(q && { q }) }} page={page} more={more} />
    </main>
  );
}
