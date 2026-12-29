import Link from "next/link";
import { Pager, pageOf } from "@/components/Pager";
import { StatusTag } from "@/components/StatusTag";
import { limitsFor, staffPage } from "@/lib/auth";
import { listAll } from "@/lib/campaigns";
import { num } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";

export default async function Mine({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await staffPage();
  const [t, lang, page, limits] = [await getT(), await getLang(), pageOf((await searchParams).page), await limitsFor(user)];
  const { rows, more } = await listAll({ ownerId: user.id, page });
  return (
    <main className="wide">
      <header className="manage-head">
        <h1>{t("আমার ক্যাম্পেইন", "My campaigns")}</h1>
        {limits.canCreate && <Link className="btn primary" href="/create">{t("নতুন ইভেন্টের পেজ", "New event page")}</Link>}
      </header>
      {rows.length ? (
        <ul className="rows">
          {rows.map((c) => (
            <li key={c.id}>
              <img className="checker" src={`/api/frames/${c.frames[0]}?thumb`} alt="" width={56} height={56} />
              <div className="grow">
                <Link href={`/staff/campaigns/${c.id}`}><strong>{c.title}</strong></Link>
                <span className="hint">/c/{c.slug}</span>
              </div>
              <span className="hint">{t(`${num(c.downloads, lang)} ডাউনলোড`, `${num(c.downloads, lang)} downloads`)}</span>
              <StatusTag c={c} />
            </li>
          ))}
        </ul>
      ) : (
        <p>{t("এখনো কোনো ক্যাম্পেইন নেই। প্রতিটি ইভেন্টের জন্য আলাদা পেজ বানান।", "No campaigns yet. Make a separate page for each event.")}</p>
      )}
      <Pager params={{}} page={page} more={more} />
    </main>
  );
}
