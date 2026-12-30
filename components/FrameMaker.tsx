"use client";

import { useEffect, useRef, useState } from "react";
import { drawFrame, HEIGHT, loadFrameFont, STYLES, WIDTH, type FrameDesign, type Shape } from "@/lib/draw-frame";
import { loadImage, toBlob, useAction, useT } from "./client";

const PALETTES = [
  ["#12172B", "#F4B740"],
  ["#0B4F3C", "#E5484D"],
  ["#1D3FBF", "#7FD6FF"],
  ["#7A1F33", "#E8C48A"],
  ["#F4F1EA", "#C2452D"],
  ["#4B2A7B", "#FF9E7A"],
];

/** Makes a frame from a few choices, for people without a designer. */
export function FrameMaker({ title, onDone }: { title: string; onDone: (png: Blob) => Promise<void> }) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [d, setD] = useState<FrameDesign>({ style: "fade", main: PALETTES[0][0], accent: PALETTES[0][1], title, sub: "" });
  const [shape, setShape] = useState<Shape>("square");
  const [added, setAdded] = useState<Shape[]>([]);
  const { busy, error, run } = useAction();
  const set = (patch: Partial<FrameDesign>) => {
    setD((old) => ({ ...old, ...patch }));
    setAdded([]);
  };
  const other: Shape = shape === "square" ? "portrait" : "square";

  useEffect(() => {
    const paint = () => canvas.current && drawFrame(canvas.current.getContext("2d")!, d, shape);
    paint();
    void loadFrameFont().then(paint);
  }, [d, shape]);

  const names = {
    fade: t("ফেড", "Fade"),
    border: t("বর্ডার", "Border"),
    ring: t("গোল", "Round"),
    arch: t("খিলান", "Arch"),
    diagonal: t("কোনাকুনি", "Diagonal"),
  };

  return (
    <div className="maker">
      <canvas ref={canvas} width={WIDTH} height={HEIGHT[shape]} className="sitter" role="img" aria-label={t("ফ্রেমের প্রিভিউ", "Frame preview")} />
      <div className="stack">
        <fieldset className="shapes">
          <legend>{t("সাইজ", "Size")}</legend>
          {(["square", "portrait"] as const).map((s) => (
            <button key={s} type="button" className={`shape ${s}`} aria-pressed={shape === s} onClick={() => setShape(s)}>
              <i aria-hidden="true" />
              <span>
                {s === "square" ? "Square" : "Portrait"}
                <small>{WIDTH}×{HEIGHT[s]}</small>
              </span>
            </button>
          ))}
        </fieldset>
        <label className="field">
          <span>{t("ফ্রেমে বড় লেখা", "Big text on the frame")}</span>
          <input value={d.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="field">
          <span>{t("ছোট লেখা (চাইলে)", "Small text (optional)")}</span>
          <input value={d.sub} maxLength={80} placeholder={t("তারিখ, জায়গা বা হ্যাশট্যাগ", "Date, place or hashtag")} onChange={(e) => set({ sub: e.target.value })} />
        </label>
        <fieldset className="chips">
          <legend>{t("ধরন", "Style")}</legend>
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
        {added.length > 0 && (
          <p className="ok" role="status">
            {t("ফ্রেম যোগ হয়েছে।", "Frame added.")}{" "}
            {!added.includes(other) && (
              <button type="button" className="text-btn" onClick={() => setShape(other)}>
                {other === "portrait" ? t("এটার portrait সাইজও বানান", "Make it in portrait too") : t("এটার square সাইজও বানান", "Make it in square too")}
              </button>
            )}
          </p>
        )}
        <button type="button" className="btn primary" disabled={busy || added.includes(shape)} onClick={() =>
            run(async () => {
              await onDone(await toBlob(canvas.current!));
              setAdded([...added, shape]);
            })
          }>
          {busy ? t("যোগ হচ্ছে…", "Adding…") : t("এই ফ্রেম যোগ করুন", "Add this frame")}
        </button>
      </div>
    </div>
  );
}
