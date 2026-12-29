import Link from "next/link";
import { CampaignCard } from "@/components/CampaignCard";
import { HeroDemo } from "@/components/HeroDemo";
import { Public } from "@/components/Public";
import { currentUser } from "@/lib/auth";
import { listPublic } from "@/lib/campaigns";
import { getLang, getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

export default async function Home() {
  const [t, lang, s, user] = [await getT(), await getLang(), await getSettings(), await currentUser()];
  const latest = s.showExplore ? (await listPublic("", 1, 8)).rows : [];
  return (
    <Public>
      <main>
        <section className="hero">
          <div className="hero-text">
            <h1>{t("আপনার ইভেন্টের ফ্রেম, সবার ছবিতে", "Your event's frame on everyone's photo")}</h1>
            <p>
              {t(
                "ফ্রেম দিন, একটা লিংক পান। লিংক খুলে সবাই নিজের ছবি বসিয়ে ডাউনলোড আর পোস্ট করবে।",
                "Add a frame, get a link. People open it, drop in their photo, download and post.",
              )}
            </p>
            <div className="row">
              {(s.openCreation || user) && <Link href="/create" className="btn ink big">{t("ক্যাম্পেইন বানান", "Create a campaign")}</Link>}
              {latest.length > 0 && <Link href="/explore" className="btn ghost big">{t("ক্যাম্পেইন দেখুন", "Browse campaigns")}</Link>}
            </div>
            {s.openCreation && <p className="hint">{t("ফ্রি, অ্যাকাউন্ট লাগে না।", "Free, no account needed.")}</p>}
          </div>
          <HeroDemo />
        </section>
        {latest.length > 0 && (
          <section className="wide">
            <h2>{t("এখন চলছে", "Running now")}</h2>
            <div className="grid">{latest.map((c) => <CampaignCard key={c.id} c={c} t={t} lang={lang} />)}</div>
          </section>
        )}
      </main>
    </Public>
  );
}
