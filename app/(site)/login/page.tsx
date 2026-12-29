import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AccountForms";
import { currentUser } from "@/lib/auth";
import { getT } from "@/lib/lang";

export default async function Login() {
  if (await currentUser()) redirect("/staff");
  const t = await getT();
  return (
    <main className="narrow">
      <h1>{t("Admin লগইন", "Admin login")}</h1>
      <LoginForm />
    </main>
  );
}
