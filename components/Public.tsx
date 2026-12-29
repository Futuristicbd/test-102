import { currentUser } from "@/lib/auth";
import { getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

/** Wraps public pages. Staff still see them during maintenance. */
export async function Public({ children }: { children: React.ReactNode }) {
  const [{ maintenance }, user, t] = [await getSettings(), await currentUser(), await getT()];
  if (!maintenance || user) return children;
  return (
    <main className="narrow">
      <h1>{t("সাইটে কাজ চলছে", "We're doing some maintenance")}</h1>
      <p>{t("কিছুক্ষণ পরে আবার আসুন।", "Come back in a little while.")}</p>
    </main>
  );
}
