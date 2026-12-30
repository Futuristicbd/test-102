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
            <h1>{t("যেকোনো ইভেন্টের ফটো ফ্রেম বানিয়ে শেয়ার করুন", "Make a photo frame for any event and share it")}</h1>
            <p>
              {t(
                "আপনি শুধু লিংকটা পাঠাবেন। সবাই সেখানে নিজের ছবিতে ফ্রেম বসিয়ে ডাউনলোড করতে পারবে।",
                "Just send the link. Everyone can put the frame on their own photo and download it.",
              )}
            </p>
            <div className="row">
              {(s.openCreation || user) && <Link href="/create" className="btn primary big">{t("ক্যাম্পেইন বানান", "Create a campaign")}</Link>}
              {latest.length > 0 && <Link href="/explore" className="btn big">{t("ক্যাম্পেইন দেখুন", "Browse campaigns")}</Link>}
            </div>
            {s.openCreation && <p className="hint">{t("একদম ফ্রি, অ্যাকাউন্টও খুলতে হবে না।", "Free, no account needed.")}</p>}
          </div>
          <HeroDemo />
        </section>
        <section className="wide how">
          <h2>{t("যেভাবে কাজ করে", "How it works")}</h2>
          <ol>
            <li>
              <h3>{t("ফ্রেম বানান", "Make a frame")}</h3>
              <p>{t("এখানেই বানাতে পারেন, আবার নিজের ডিজাইনও আপলোড করতে পারেন। Square আর portrait দুই সাইজেই হয়।", "Make one here or upload your own design, in square or portrait.")}</p>
            </li>
            <li>
              <h3>{t("লিংক শেয়ার করুন", "Share the link")}</h3>
              <p>{t("প্রতিটি ইভেন্টের জন্য আলাদা পেজ, লিংক আর QR কোড পাবেন।", "Every event gets its own page, link and QR code.")}</p>
            </li>
            <li>
              <h3>{t("সবাই ছবি পোস্ট করবে", "Everyone posts")}</h3>
              <p>{t("ছবি ডাউনলোড করার সময় আপনার লেখা ক্যাপশনটাও কপি হয়ে যাবে।", "They add a photo and download. The caption is copied for them.")}</p>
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
