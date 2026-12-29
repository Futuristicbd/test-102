import { SettingsForm } from "@/components/SuperForms";
import { staffPage } from "@/lib/auth";
import { getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

export default async function SettingsPage() {
  await staffPage(true);
  const t = await getT();
  return (
    <main className="narrow">
      <h1>{t("সেটিংস", "Settings")}</h1>
      <SettingsForm initial={await getSettings()} />
    </main>
  );
}
