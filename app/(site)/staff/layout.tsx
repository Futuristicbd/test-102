import Link from "next/link";
import { currentUser, isSuper } from "@/lib/auth";
import { getT } from "@/lib/lang";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const [user, t] = [await currentUser(), await getT()];
  return (
    <>
      {user && !user.must_change_pw && (
        <nav className="staff-nav" aria-label="Admin">
          <Link href="/staff">{t("আমার ক্যাম্পেইন", "My campaigns")}</Link>
          {isSuper(user) && (
            <>
              <Link href="/staff/all">{t("সব ক্যাম্পেইন", "All campaigns")}</Link>
              <Link href="/staff/admins">{t("Admin-রা", "Admins")}</Link>
              <Link href="/staff/settings">{t("সেটিংস", "Settings")}</Link>
              <Link href="/staff/log">{t("কাজের লগ", "Activity log")}</Link>
            </>
          )}
          <Link href="/staff/account">{t("পাসওয়ার্ড", "Password")}</Link>
        </nav>
      )}
      {children}
    </>
  );
}
