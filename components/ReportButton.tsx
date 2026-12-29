"use client";

import { useState } from "react";
import { api, useAction, useT } from "./client";

export function ReportButton({ id }: { id: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  if (sent) return <p className="hint" role="status">{t("রিপোর্ট পাওয়া গেছে। আমরা দেখব।", "Report received. We'll look into it.")}</p>;
  if (!open) return <button className="text-btn" onClick={() => setOpen(true)}>{t("রিপোর্ট করুন", "Report this campaign")}</button>;
  return (
    <form
      className="report"
      onSubmit={(e) => {
        e.preventDefault();
        const json = Object.fromEntries(new FormData(e.currentTarget));
        void run(async () => {
          await api(`/api/campaigns/${id}/report`, { json });
          setSent(true);
        });
      }}
    >
      <label className="field">
        <span>{t("সমস্যা কী?", "What's wrong?")}</span>
        <select name="reason">
          <option value="offensive">{t("আপত্তিকর", "Offensive")}</option>
          <option value="copyright">{t("অনুমতি ছাড়া লোগো বা ছবি", "Uses a logo or image without permission")}</option>
          <option value="scam">{t("প্রতারণা", "Scam")}</option>
          <option value="other">{t("অন্য কিছু", "Something else")}</option>
        </select>
      </label>
      <label className="field">
        <span>{t("বিস্তারিত (চাইলে)", "Details (optional)")}</span>
        <textarea name="detail" rows={2} maxLength={500} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn small" disabled={busy}>{t("রিপোর্ট পাঠান", "Send report")}</button>
    </form>
  );
}
