"use client";

import { useEffect, useRef, useState } from "react";
import { drawFrame, HEIGHT, loadFrameFont, WIDTH, type FrameDesign, type Shape } from "@/lib/draw-frame";
import { loadImage, useAction, useLang, useT } from "./client";

/** Three sample frames hung side by side. Visitors can see their own photo in all of them at once. */
export function HeroDemo() {
  const t = useT();
  const lang = useLang();
  const wall = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const { error, run } = useAction();

  useEffect(() => {
    let current = true;
    const samples: (FrameDesign & { shape: Shape })[] = [
      { shape: "portrait", style: "fade", main: "#0B4F3C", accent: "#E5484D", title: t("বিজয়ের শুভেচ্ছা", "Happy Victory Day"), sub: t("১৬ ডিসেম্বর", "16 December") },
      { shape: "square", style: "border", main: "#F4F1EA", accent: "#C2452D", title: t("টেক ফেস্ট ২০২৭", "Tech Fest 2027"), sub: "" },
      { shape: "square", style: "arch", main: "#7A1F33", accent: "#E8C48A", title: t("রাফি ও মায়ার বিয়ে", "Rafi & Maya's wedding"), sub: "" },
    ];
    const canvases = [...wall.current!.querySelectorAll("canvas")];
    const paint = (photos: (HTMLImageElement | null)[]) =>
      canvases.forEach((c, i) => {
        const layer = document.createElement("canvas");
        [layer.width, layer.height] = [WIDTH, HEIGHT[samples[i].shape]];
        drawFrame(layer.getContext("2d")!, samples[i], samples[i].shape);
        const g = c.getContext("2d")!;
        g.imageSmoothingQuality = "high";
        const p = photos[i];
        if (p) {
          const s = Math.max(c.width / p.width, c.height / p.height);
          g.drawImage(p, (c.width - p.width * s) / 2, (c.height - p.height * s) * 0.3, p.width * s, p.height * s);
        }
        g.drawImage(layer, 0, 0, c.width, c.height);
      });
    void (async () => {
      const photos = photo ? [photo, photo, photo] : await Promise.all([1, 2, 3].map((n) => loadImage(`/sitter-${n}.webp`).catch(() => null)));
      if (current) paint(photos);
      await loadFrameFont();
      if (current) paint(photos);
    })();
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes with lang
  }, [photo, lang]);

  return (
    <div className="hero-demo">
      <div className="hero-wall" ref={wall}>
        {[0, 1, 2].map((i) => (
          <canvas
            key={i}
            // About twice its size on screen, so the small text stays sharp when scaled down.
            width={i ? 480 : 760}
            height={i ? 480 : 950}
            role="img"
            aria-label={[
              t("Portrait ফ্রেমের নমুনা: বিজয় দিবস", "Portrait frame example: Victory Day"),
              t("Square ফ্রেমের নমুনা: ক্যাম্পাস ফেস্ট", "Square frame example: campus fest"),
              t("Square ফ্রেমের নমুনা: বিয়ে", "Square frame example: wedding"),
            ][i]}
          />
        ))}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        data-testid="hero-photo"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void run(async () => setPhoto(await loadImage(URL.createObjectURL(f))));
        }}
      />
      <button type="button" className="text-btn" onClick={() => file.current?.click()}>
        {photo ? t("অন্য ছবি দিয়ে দেখুন", "Try another photo") : t("নিজের ছবি দিয়ে দেখুন", "Try it with your photo")}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
