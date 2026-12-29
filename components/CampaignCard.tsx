import Link from "next/link";
import type { Campaign } from "@/lib/campaigns";
import { colorOf } from "@/lib/colors";
import { num, type Lang, type T } from "@/lib/i18n";

export function CampaignCard({ c, t, lang }: { c: Campaign; t: T; lang: Lang }) {
  return (
    <Link href={`/c/${c.slug}`} className="card" style={{ "--page": colorOf(c.color) } as React.CSSProperties}>
      <span className="card-photo">
        <img src={`/api/frames/${c.frames[0]}?thumb`} alt="" loading="lazy" width={480} height={480} />
      </span>
      <strong>{c.title}</strong>
      <span className="hint">
        {c.organizer || (c.downloads > 0 ? t(`${num(c.downloads, lang)} জন ব্যবহার করেছেন`, `Used ${num(c.downloads, lang)} times`) : t("নতুন", "New"))}
      </span>
    </Link>
  );
}
