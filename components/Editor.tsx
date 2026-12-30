"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { HEIGHT, WIDTH } from "@/lib/draw-frame";
import { api, copyText, CopyButton, loadImage, toBlob, useAction, useT } from "./client";

const clampZoom = (z: number) => Math.min(5, Math.max(0.3, z));
type Point = { x: number; y: number };

type Props = {
  campaign: { id: string; slug: string; frames: string[]; tall: boolean[]; captions: string[] };
  /** The campaign's title and details, placed above the controls. */
  children: ReactNode;
};

export function Editor({ campaign, children }: Props) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = useRef<HTMLImageElement | null>(null);
  const frame = useRef<HTMLImageElement | null>(null);
  const sitter = useRef<HTMLImageElement | null>(null);
  // x and y are measured from the middle, so the photo stays put when the frame's shape changes.
  const view = useRef({ x: 0, y: 0, zoom: 1, rot: 0 });
  const pointers = useRef(new Map<number, Point>());

  const [active, setActive] = useState(0);
  const height = campaign.tall[active] ? HEIGHT.portrait : HEIGHT.square;
  const [hasPhoto, setHasPhoto] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [caption, setCaption] = useState(0);
  const [result, setResult] = useState<{ url: string; file: File; canShare: boolean } | null>(null);
  const { busy, error, run } = useAction();

  const draw = useCallback(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    const { width: w, height: h } = g.canvas;
    const cover = (img: HTMLImageElement) => Math.max(w / img.width, h / img.height);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    const p = photo.current;
    if (p) {
      const v = view.current;
      const s = cover(p) * v.zoom;
      g.save();
      g.translate(w / 2 + v.x, h / 2 + v.y);
      g.rotate((v.rot * Math.PI) / 180);
      g.drawImage(p, (-p.width * s) / 2, (-p.height * s) / 2, p.width * s, p.height * s);
      g.restore();
    } else if (sitter.current) {
      const s = cover(sitter.current);
      g.drawImage(sitter.current, (w - sitter.current.width * s) / 2, 0, sitter.current.width * s, sitter.current.height * s);
    }
    if (frame.current) g.drawImage(frame.current, 0, 0, w, h);
  }, []);

  useEffect(() => {
    void api(`/api/campaigns/${campaign.id}/event`, { json: { type: "view" } }).catch(() => {});
  }, [campaign.id]);

  useEffect(() => {
    let current = true;
    frame.current = null; // it may have the other shape
    draw();
    if (!sitter.current) {
      void loadImage("/sitter-1.webp")
        .then((img) => {
          sitter.current = img;
          draw();
        })
        .catch(() => {});
    }
    void loadImage(`/api/frames/${campaign.frames[active]}`)
      .then((img) => {
        if (!current) return;
        frame.current = img;
        draw();
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [active, campaign.frames, draw]);

  const zoomTo = useCallback(
    (z: number) => {
      const v = view.current;
      const next = clampZoom(z);
      // Zoom around the middle of the picture, not the middle of the photo.
      v.x *= next / v.zoom;
      v.y *= next / v.zoom;
      v.zoom = next;
      setZoom(next);
      draw();
    },
    [draw],
  );

  function reset() {
    view.current = { x: 0, y: 0, zoom: 1, rot: 0 };
    setZoom(1);
    draw();
  }

  const pick = (f?: File) =>
    f &&
    run(async () => {
      photo.current = await loadImage(URL.createObjectURL(f));
      setHasPhoto(true);
      reset();
    });

  // React's onWheel is passive, so the page would scroll along.
  useEffect(() => {
    const el = canvas.current!;
    const onWheel = (e: WheelEvent) => {
      if (!photo.current) return;
      e.preventDefault();
      zoomTo(view.current.zoom * Math.exp(-e.deltaY / 600));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  function onMove(e: React.PointerEvent) {
    const map = pointers.current;
    const prev = map.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...map].find(([id]) => id !== e.pointerId)?.[1];
    map.set(e.pointerId, now);
    if (other) {
      const dist = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y) || 1;
      zoomTo((view.current.zoom * dist(now)) / dist(prev));
    }
    const k = WIDTH / canvas.current!.getBoundingClientRect().width / (other ? 2 : 1);
    view.current.x += (now.x - prev.x) * k;
    view.current.y += (now.y - prev.y) * k;
    draw();
  }
  const onUp = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);

  const save = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  };

  const finish = () =>
    run(async () => {
      const blob = await toBlob(canvas.current!);
      const out = new File([blob], `${campaign.slug}.png`, { type: "image/png" });
      const url = URL.createObjectURL(blob);
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url, file: out, canShare: !!navigator.canShare?.({ files: [out] }) });
      save(url, out.name);
      if (campaign.captions.length) await copyText(campaign.captions[caption]);
      dialog.current?.showModal();
      void api(`/api/campaigns/${campaign.id}/event`, { json: { type: "download" } }).catch(() => {});
    });

  return (
    <div className="editor">
      <div className="editor-intro">{children}</div>
      <div className="editor-stage">
        <canvas
          ref={canvas}
          width={WIDTH}
          height={height}
          role="img"
          aria-label={t("ফ্রেমসহ আপনার ছবি", "Your photo in the frame")}
          className={hasPhoto ? "is-live" : ""}
          onClick={() => !hasPhoto && file.current?.click()}
          onPointerDown={(e) => {
            if (!hasPhoto) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void pick(e.dataTransfer.files[0]);
          }}
        />
        {hasPhoto && (
          <div className="tools">
            <label className="zoom">
              <span>{t("জুম", "Zoom")}</span>
              <input type="range" min={-1.2} max={1.6} step={0.01} value={Math.log(zoom)} onChange={(e) => zoomTo(Math.exp(+e.target.value))} />
            </label>
            <button
              type="button"
              className="btn small"
              onClick={() => {
                view.current.rot += 90;
                draw();
              }}
            >
              {t("ঘোরান", "Rotate")}
            </button>
            <button type="button" className="btn small" onClick={reset}>
              {t("আগের মতো", "Reset")}
            </button>
          </div>
        )}
      </div>

      <div className="editor-side">
        {campaign.frames.length > 1 && (
          <fieldset className="frames">
            <legend>{t("ফ্রেম বেছে নিন", "Choose a frame")}</legend>
            {campaign.frames.map((id, i) => (
              <button
                key={id}
                type="button"
                aria-pressed={i === active}
                aria-label={campaign.tall[i] ? t(`ফ্রেম ${i + 1}, portrait`, `Frame ${i + 1}, portrait`) : t(`ফ্রেম ${i + 1}, square`, `Frame ${i + 1}, square`)}
                onClick={() => setActive(i)}
              >
                <img className="sitter" src={`/api/frames/${id}?thumb`} alt="" />
              </button>
            ))}
          </fieldset>
        )}

        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          data-testid="photo"
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="stack">
          <button type="button" className={hasPhoto ? "btn" : "btn primary big"} onClick={() => file.current?.click()}>
            {hasPhoto ? t("ছবি বদলান", "Change photo") : t("আপনার ছবি দিন", "Add your photo")}
          </button>
          {hasPhoto && (
            <button type="button" className="btn primary big" disabled={busy} onClick={finish}>
              {t("ডাউনলোড করুন", "Download")}
            </button>
          )}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <p className="hint">
          {hasPhoto
            ? t("ছবি টেনে সরান, দুই আঙুলে বড়-ছোট করুন।", "Drag to move, pinch or scroll to zoom.")
            : t("ছবি আপনার ফোনেই থাকে, কোথাও আপলোড হয় না।", "Your photo stays on your device. It is never uploaded.")}
        </p>

        {campaign.captions.length > 0 && (
          <div className="captions">
            <h2>{t("ক্যাপশন", "Captions")}</h2>
            {campaign.captions.map((c, i) => (
              <div key={i} className="caption">
                <p>{c}</p>
                <div onClick={() => setCaption(i)}>
                  <CopyButton text={c} className="btn small">{t("কপি করুন", "Copy")}</CopyButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <dialog ref={dialog} className="result" aria-label={t("আপনার ছবি তৈরি", "Your picture is ready")}>
        {result && (
          <>
            <h2>{t("আপনার ছবি তৈরি", "Your picture is ready")}</h2>
            <img src={result.url} alt={t("ফ্রেমসহ আপনার ছবি", "Your photo in the frame")} />
            <p className="hint">
              {campaign.captions.length > 0 && t("ক্যাপশন কপি হয়েছে, পোস্টে পেস্ট করুন। ", "The caption is copied, paste it in your post. ")}
              {t("ডাউনলোড না হলে ছবিটি চেপে ধরে সেভ করুন।", "If nothing downloaded, press and hold the picture to save it.")}
            </p>
            <div className="row">
              {result.canShare && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={() =>
                    navigator.share({ files: [result.file], text: campaign.captions[caption] }).catch(() => {}) // closed the sheet
                  }
                >
                  {t("সরাসরি পোস্ট করুন", "Post it now")}
                </button>
              )}
              <button type="button" className="btn" onClick={() => save(result.url, result.file.name)}>
                {t("আবার ডাউনলোড", "Download again")}
              </button>
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>
                {t("বন্ধ করুন", "Close")}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
