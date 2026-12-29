import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampaignCard } from "@/components/CampaignCard";
import { Pager, pageOf } from "@/components/Pager";
import { Public } from "@/components/Public";
import { listPublic } from "@/lib/campaigns";
import { getLang, getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("ক্যাম্পেইন", "Campaigns") };
}

export default async function Explore({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  if (!(await getSettings()).showExplore) notFound();
  const [{ q: rawQ, page: rawPage }, t, lang] = [await searchParams, await getT(), await getLang()];
  const q = String(rawQ ?? "").trim().slice(0, 100);
  const page = pageOf(rawPage);
  const { rows, more } = await listPublic(q, page);
  return (
    <Public>
      <main className="wide">
        <h1>{t("ক্যাম্পেইন", "Campaigns")}</h1>
        <form className="search" role="search">
          <input type="search" name="q" defaultValue={q} aria-label={t("ক্যাম্পেইন খুঁজুন", "Search campaigns")} placeholder={t("নাম বা আয়োজক", "Name or organizer")} />
          <button className="btn">{t("খুঁজুন", "Search")}</button>
        </form>
        {rows.length ? (
          <div className="grid">{rows.map((c) => <CampaignCard key={c.id} c={c} t={t} lang={lang} />)}</div>
        ) : (
          <p>{q ? t("এই নামে কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।", "Nothing matches. Try another word.") : t("এখনো কোনো ক্যাম্পেইন নেই। প্রথমটি আপনিই বানান।", "No campaigns yet. Make the first one.")}</p>
        )}
        <Pager params={q ? { q } : {}} page={page} more={more} />
      </main>
    </Public>
  );
}
