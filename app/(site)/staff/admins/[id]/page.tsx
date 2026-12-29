import { notFound } from "next/navigation";
import { AdminForm } from "@/components/SuperForms";
import { staffPage } from "@/lib/auth";
import { isUuid } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { getSettings, type Limits } from "@/lib/settings";

type Row = { id: string; username: string; display_name: string; note: string; is_active: boolean; overrides: Partial<Limits> };

export default async function Admin({ params }: { params: Promise<{ id: string }> }) {
  await staffPage(true);
  const { id } = await params;
  const [u] = isUuid(id)
    ? await db()<Row[]>`select id, username, display_name, note, is_active, overrides from users where id = ${id} and role = 'admin'`
    : [];
  if (!u) notFound();
  return (
    <main className="narrow">
      <h1>{u.display_name || u.username}</h1>
      <AdminForm user={{ ...u }} defaults={(await getSettings()).adminLimits} />
    </main>
  );
}
