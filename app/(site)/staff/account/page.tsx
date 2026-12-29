import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/AccountForms";
import { currentUser } from "@/lib/auth";
import { getT } from "@/lib/lang";

export default async function Account() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const t = await getT();
  return (
    <main className="narrow">
      <h1>{t("পাসওয়ার্ড বদলান", "Change password")}</h1>
      {user.must_change_pw && <p className="note">{t("শুরু করার আগে নিজের একটি পাসওয়ার্ড দিন।", "Set your own password before you start.")}</p>}
      <PasswordForm />
    </main>
  );
}
