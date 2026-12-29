import { notFound } from "next/navigation";
import { ManageCampaign } from "@/components/ManageCampaign";
import { isSuper, limitsFor, staffPage } from "@/lib/auth";
import { byId } from "@/lib/campaigns";

export default async function StaffCampaign({ params }: { params: Promise<{ id: string }> }) {
  const user = await staffPage();
  const c = await byId((await params).id);
  if (!c || (!isSuper(user) && c.owner_id !== user.id)) notFound();
  return <ManageCampaign c={c} limits={await limitsFor(user)} after={c.owner_id === user.id ? "/staff" : "/staff/all"} staff />;
}
