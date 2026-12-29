import { notFound } from "next/navigation";
import { ManageCampaign } from "@/components/ManageCampaign";
import { limitsFor } from "@/lib/auth";
import { byManageKey } from "@/lib/campaigns";

export const metadata = { title: "Manage" };

export default async function Manage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const c = await byManageKey(key);
  if (!c) notFound();
  return <ManageCampaign c={c} limits={await limitsFor(null)} manageKey={key} after="/my" staff={false} />;
}
