import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/components/Editor";
import { Public } from "@/components/Public";
import { ReportButton } from "@/components/ReportButton";
import { SharePanel } from "@/components/SharePanel";
import { bySlug } from "@/lib/campaigns";
import { colorOf } from "@/lib/colors";
import { databaseUrl } from "@/lib/db-url.mjs";
import { num } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = databaseUrl() ? await bySlug((await params).slug) : null;
  if (!c) return {};
  const t = await getT();
  const description = c.description.slice(0, 200) || t("আপনার ছবিতে ফ্রেম বসিয়ে ডাউনলোড করুন।", "Add the frame to your photo and download it.");
  const image = { url: `/api/og/${c.slug}?v=${c.frames[0].slice(0, 8)}`, width: 1200, height: 630 };
  return {
    title: c.title,
    description,
    robots: c.listed ? undefined : { index: false },
    openGraph: { title: c.title, description, images: [image], type: "website", url: `/c/${c.slug}` },
    twitter: { card: "summary_large_image", title: c.title, description, images: [image.url] },
  };
}

export default async function CampaignPage({ params }: Props) {
  const c = await bySlug((await params).slug);
  if (!c) notFound();
  const [t, lang] = [await getT(), await getLang()];
  return (
    <Public>
      <main className="campaign" style={{ "--page": colorOf(c.color) } as React.CSSProperties}>
        <header>
          <h1>{c.title}</h1>
          {c.organizer && <p>{c.organizer}</p>}
        </header>
        <div className="wide">
          <Editor campaign={{ id: c.id, slug: c.slug, frames: c.frames, captions: c.captions }} />
          <div className="about">
            {(c.description || c.downloads > 0) && (
              <div>
                {c.description && <p className="prose">{c.description}</p>}
                {c.downloads > 0 && <p className="hint">{t(`${num(c.downloads, lang)} বার ডাউনলোড হয়েছে`, `Downloaded ${num(c.downloads, lang)} times`)}</p>}
              </div>
            )}
            <div>
              <h2>{t("বন্ধুদের জানান", "Tell your friends")}</h2>
              <SharePanel slug={c.slug} title={c.title} />
            </div>
          </div>
          <ReportButton id={c.id} />
        </div>
      </main>
    </Public>
  );
}
