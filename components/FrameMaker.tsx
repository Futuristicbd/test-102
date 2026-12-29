"use client";

import { useEffect, useRef, useState } from "react";
import { drawFrame, loadFrameFont, STYLES, type FrameDesign } from "@/lib/draw-frame";
import { loadImage, toBlob, useAction, useT } from "./client";

const PALETTES = [
  ["#C2185B", "#FFB300"],
  ["#006A4E", "#F42A41"],
  ["#0A4D8C", "#FFD23F"],
  ["#3B1346", "#FF7A3D"],
  ["#8C1C13", "#E9C46A"],
  ["#12333A", "#4FD1B5"],
];

/** Makes a frame from a few choices, for people without a designer. */
export function FrameMaker({ title, onDone }: { title: string; onDone: (png: Blob) => Promise<void> }) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [d, setD] = useState<FrameDesign>({ style: "ribbon", main: PALETTES[0][0], accent: PALETTES[0][1], title, sub: "" });
  const { busy, error, run } = useAction();
  const set = (patch: Partial<FrameDesign>) => setD((old) => ({ ...old, ...patch }));

  useEffect(() => {
    const paint = () => canvas.current && drawFrame(canvas.current.getContext("2d")!, d);
    paint();
    void loadFrameFont().then(paint);
  }, [d]);

  const names = {
    ribbon: t("চারকোনা", "Square"),
    ring: t("গোল", "Round"),
    arch: t("খিলান", "Arch"),
    corner: t("কোনাকুনি", "Diagonal"),
    wave: t("ঢেউ", "Wave"),
  };

  return (
    <div className="maker">
      <canvas ref={canvas} width={1080} height={1080} className="checker" role="img" aria-label={t("ফ্রেমের প্রিভিউ", "Frame preview")} />
      <div className="stack">
        <label className="field">
          <span>{t("ফ্রেমে বড় লেখা", "Big text on the frame")}</span>
          <input value={d.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="field">
          <span>{t("ছোট লেখা (চাইলে)", "Small text (optional)")}</span>
          <input value={d.sub} maxLength={80} placeholder={t("তারিখ, জায়গা বা হ্যাশট্যাগ", "Date, place or hashtag")} onChange={(e) => set({ sub: e.target.value })} />
        </label>
        <fieldset className="chips">
          <legend>{t("ধরন", "Shape")}</legend>
          {STYLES.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={d.style === s} onClick={() => set({ style: s })}>
              {names[s]}
            </button>
          ))}
        </fieldset>
        <fieldset className="chips">
          <legend>{t("রং", "Colours")}</legend>
          {PALETTES.map(([main, accent], i) => (
            <button
              key={main}
              type="button"
              className="swatch"
              aria-label={t(`রং ${i + 1}`, `Colours ${i + 1}`)}
              aria-pressed={d.main === main}
              style={{ background: `linear-gradient(135deg, ${main} 62%, ${accent} 62%)` }}
              onClick={() => set({ main, accent })}
            />
          ))}
          <label className="custom-color">
            <input type="color" value={d.main} onChange={(e) => set({ main: e.target.value })} />
            <span>{t("মূল", "Main")}</span>
          </label>
          <label className="custom-color">
            <input type="color" value={d.accent} onChange={(e) => set({ accent: e.target.value })} />
            <span>{t("সাজ", "Trim")}</span>
          </label>
        </fieldset>
        <label className="field">
          <span>{t("লোগো (চাইলে)", "Logo (optional)")}</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void run(async () => set({ logo: await loadImage(URL.createObjectURL(f)) }));
              else set({ logo: undefined });
            }}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="button" className="btn primary" disabled={busy} onClick={() => run(async () => onDone(await toBlob(canvas.current!)))}>
          {busy ? t("যোগ হচ্ছে…", "Adding…") : t("এই ফ্রেম যোগ করুন", "Add this frame")}
        </button>
      </div>
    </div>
  );
}
