import type { Metadata } from "next";
import { CampaignForm } from "@/components/CampaignForm";
import { Public } from "@/components/Public";
import { currentUser, limitsFor } from "@/lib/auth";
import { errorText } from "@/lib/i18n";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("নতুন ক্যাম্পেইন", "New campaign") };
}

export default async function Create() {
  const [user, t] = [await currentUser(), await getT()];
  const limits = await limitsFor(user);
  return (
    <Public>
      <main className="narrow">
        {limits.canCreate ? (
          <>
            <h1 className="hide-when-launched">{t("নতুন ক্যাম্পেইন", "New campaign")}</h1>
            <CampaignForm limits={limits} staff={!!user} />
          </>
        ) : (
          <p>{errorText(user ? "forbidden" : "closed", t)}</p>
        )}
      </main>
    </Public>
  );
}
