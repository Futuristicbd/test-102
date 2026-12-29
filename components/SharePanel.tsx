"use client";

import { useEffect, useState } from "react";
import { CopyButton, useT } from "./client";

export function SharePanel({ slug, title, invite }: { slug: string; title: string; invite?: string }) {
  const t = useT();
  const [url, setUrl] = useState(`/c/${slug}`);
  const [qr, setQr] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    setUrl(`${location.origin}/c/${slug}`);
    setCanShare(!!navigator.share);
  }, [slug]);

  async function openQr() {
    const QR = await import("qrcode");
    setQr(await QR.toDataURL(url, { width: 1000, margin: 2, color: { dark: "#3B1346" } }));
    setShowQr(true);
  }

  const message = invite ?? t(`${title}: আপনার ছবিতে ফ্রেম বসান`, `${title}: add the frame to your photo`);
  return (
    <div className="share">
      <div className="link-box">
        <input readOnly value={url} aria-label={t("ক্যাম্পেইনের লিংক", "Campaign link")} onFocus={(e) => e.target.select()} />
        <CopyButton text={url} className="btn primary">{t("লিংক কপি", "Copy link")}</CopyButton>
      </div>
      <div className="row">
        <a className="btn small" target="_blank" rel="noopener" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>
          Facebook
        </a>
        <a className="btn small" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`}>
          WhatsApp
        </a>
        {canShare && (
          <button type="button" className="btn small" onClick={() => navigator.share({ title, text: message, url }).catch(() => {})}>
            {t("অন্য অ্যাপে", "Other apps")}
          </button>
        )}
        <button type="button" className="btn small" aria-expanded={showQr} onClick={() => (showQr ? setShowQr(false) : openQr())}>
          {t("QR কোড", "QR code")}
        </button>
      </div>
      {showQr && (
        <div className="qr">
          <img src={qr} alt={t("ক্যাম্পেইনের QR কোড", "QR code for the campaign")} width={200} height={200} />
          <a className="btn small" href={qr} download={`${slug}-qr.png`}>{t("QR ডাউনলোড", "Download QR")}</a>
        </div>
      )}
    </div>
  );
}
