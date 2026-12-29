"use client";

import { useRouter } from "next/navigation";
import { readMine, saveMine } from "@/lib/my-campaigns";
import { api, useAction, useT } from "./client";

export function ManageActions({ id, status, manageKey, canDelete, after }: { id: string; status: string; manageKey?: string; canDelete: boolean; after: string }) {
  const t = useT();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const paused = status === "paused";
  return (
    <div>
      <div className="row">
        {(paused || status === "published") && (
          <button
            className="btn small"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api(`/api/campaigns/${id}`, { method: "PATCH", json: { paused: !paused }, manageKey });
                router.refresh();
              })
            }
          >
            {paused ? t("আবার চালু করুন", "Resume") : t("সাময়িক বন্ধ", "Pause")}
          </button>
        )}
        {canDelete && (
          <button
            className="btn small danger"
            disabled={busy}
            onClick={() =>
              confirm(t("ক্যাম্পেইন, ফ্রেম আর হিসাব চিরতরে মুছে যাবে। মুছবেন?", "This permanently deletes the campaign, its frames and stats. Delete it?")) &&
              run(async () => {
                await api(`/api/campaigns/${id}`, { method: "DELETE", manageKey });
                saveMine(readMine().filter((m) => m.id !== id));
                router.push(after);
                router.refresh();
              })
            }
          >
            {t("মুছে ফেলুন", "Delete")}
          </button>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
