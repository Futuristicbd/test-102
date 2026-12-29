import Link from "next/link";
import { getT } from "@/lib/lang";

export async function Pager({ params, page, more }: { params: Record<string, string>; page: number; more: boolean }) {
  const t = await getT();
  if (page === 1 && !more) return null;
  const href = (p: number) => `?${new URLSearchParams({ ...params, page: String(p) })}`;
  return (
    <nav className="row pager" aria-label={t("পাতা", "Pages")}>
      {page > 1 && <Link className="btn small" href={href(page - 1)}>{t("আগের পাতা", "Previous page")}</Link>}
      {more && <Link className="btn small" href={href(page + 1)}>{t("পরের পাতা", "Next page")}</Link>}
    </nav>
  );
}
export const pageOf = (v?: string) => Math.min(1000, Math.max(1, Math.floor(Number(v)) || 1));
