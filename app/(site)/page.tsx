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
              {(s.openCreation || user) && <Link href="/create" className="btn primary big">{t("ক্যাম্পেইন বানান", "Create a campaign")}</Link>}
              {latest.length > 0 && <Link href="/explore" className="btn big">{t("ক্যাম্পেইন দেখুন", "Browse campaigns")}</Link>}
            </div>
            {s.openCreation && <p className="hint">{t("ফ্রি, অ্যাকাউন্ট লাগে না।", "Free, no account needed.")}</p>}
          </div>
          <HeroDemo />
        </section>
        <section className="wide how">
          <h2>{t("যেভাবে কাজ করে", "How it works")}</h2>
          <ol>
            <li>
              <h3>{t("ফ্রেম দিন", "Add a frame")}</h3>
              <p>{t("নিজের ডিজাইন আপলোড করুন, নয়তো এখানেই বানিয়ে নিন। Square আর portrait দুই সাইজই চলে।", "Upload your design or make one here. Square and portrait both work.")}</p>
            </li>
            <li>
              <h3>{t("লিংক শেয়ার করুন", "Share the link")}</h3>
              <p>{t("প্রতিটি ইভেন্টের নিজের পেজ, লিংক আর QR কোড থাকে।", "Every event gets its own page, link and QR code.")}</p>
            </li>
            <li>
              <h3>{t("সবাই পোস্ট করবে", "Everyone posts")}</h3>
              <p>{t("ছবি বসিয়ে ডাউনলোড করলে ক্যাপশনও কপি হয়ে যায়।", "They add a photo and download. The caption is copied for them.")}</p>
            </li>
          </ol>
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
