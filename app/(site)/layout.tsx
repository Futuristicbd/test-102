import Link from "next/link";
import { LangSwitch, LogoutButton } from "@/components/Header";
import { currentUser, isSuper } from "@/lib/auth";
import { databaseUrl } from "@/lib/db-url.mjs";
import { getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (!databaseUrl()) return null;
  const [s, user, t] = [await getSettings(), await currentUser(), await getT()];
  const canCreate = s.openCreation || user;
  return (
    <>
      <header className="top">
        <Link href="/" className="brand">{s.siteName}</Link>
        <nav>
          {s.showExplore && <Link href="/explore">{t("ক্যাম্পেইন", "Campaigns")}</Link>}
          {!user && s.openCreation && <Link href="/my">{t("আমার", "Mine")}</Link>}
          {user && <Link href="/staff">{isSuper(user) ? "Super admin" : "Admin"}</Link>}
          <LangSwitch />
          {canCreate && <Link href="/create" className="btn small primary">{t("বানান", "Create")}</Link>}
        </nav>
      </header>
      {children}
      <footer className="foot">
        <span>{s.footerText || s.siteName}</span>
        {user ? <LogoutButton /> : <Link href="/login">{t("Admin লগইন", "Admin login")}</Link>}
      </footer>
    </>
  );
}
