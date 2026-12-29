"use client";

import { useEffect, useRef, useState } from "react";
import { drawFrame, loadFrameFont, type FrameDesign } from "@/lib/draw-frame";
import { useT } from "./client";

/** The product itself as the opening picture: one person, a different event with every tap. */
export function HeroDemo() {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const demos: (FrameDesign & { name: string })[] = [
    { name: t("বিজয় দিবস", "Victory Day"), style: "ribbon", main: "#006A4E", accent: "#F42A41", title: t("বিজয়ের শুভেচ্ছা", "Happy Victory Day"), sub: t("১৬ ডিসেম্বর", "16 December") },
    { name: t("বিয়ে", "Wedding"), style: "arch", main: "#8C1C13", accent: "#E9C46A", title: t("রাফি ও মায়ার বিয়ে", "Rafi & Maya's wedding"), sub: t("আমরা আসছি", "We'll be there") },
    { name: t("ক্যাম্পাস ফেস্ট", "Campus fest"), style: "wave", main: "#3B1346", accent: "#FF7A3D", title: t("টেক ফেস্টে দেখা হবে", "See you at Tech Fest"), sub: "#TechFest" },
    { name: t("রক্তদান", "Blood drive"), style: "ring", main: "#C2185B", accent: "#FFB300", title: t("আমি রক্ত দিয়েছি", "I gave blood"), sub: t("আপনিও দিন", "You can too") },
    { name: t("খেলা", "Match day"), style: "corner", main: "#0A4D8C", accent: "#FFD23F", title: t("আমি আমার দলের সাথে", "I'm with my team"), sub: "" },
  ];

  useEffect(() => {
    const g = canvas.current!.getContext("2d")!;
    const layer = document.createElement("canvas");
    layer.width = layer.height = 1080;
    const paint = () => {
      person(g);
      drawFrame(layer.getContext("2d")!, demos[i]);
      g.drawImage(layer, 0, 0);
    };
    paint();
    void loadFrameFont().then(paint);
    // demos is rebuilt on every render; i and the language are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, demos[0].name]);

  return (
    <div className="hero-demo">
      <canvas ref={canvas} width={1080} height={1080} role="img" aria-label={t(`${demos[i].name} ফ্রেমের নমুনা`, `${demos[i].name} frame example`)} />
      <div className="chips">
        {demos.map((d, j) => (
          <button key={d.style} type="button" className="chip" aria-pressed={i === j} onClick={() => setI(j)}>
            {d.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A flat portrait to stand in for the visitor's photo. */
function person(g: CanvasRenderingContext2D) {
  const shape = (color: string, path: () => void) => {
    g.fillStyle = color;
    g.beginPath();
    path();
    g.fill();
  };
  shape("#8FD3E8", () => g.rect(0, 0, 1080, 1080));
  shape("#FFF3C9", () => g.arc(820, 250, 110, 0, 7));
  shape("#5BB88A", () => g.ellipse(200, 900, 520, 330, 0, 0, 7));
  shape("#3F9E73", () => g.ellipse(960, 930, 480, 300, 0, 0, 7));
  shape("#24141F", () => g.ellipse(540, 430, 205, 235, 0, 0, 7)); // hair behind
  shape("#24141F", () => g.roundRect(345, 420, 390, 330, 90));
  shape("#A9653F", () => g.roundRect(470, 560, 140, 180, 50)); // neck
  shape("#FFB300", () => g.ellipse(540, 1010, 370, 330, 0, 0, 7)); // kameez
  shape("#C2185B", () => {
    g.moveTo(330, 740);
    g.quadraticCurveTo(540, 900, 750, 740);
    g.lineTo(850, 830);
    g.quadraticCurveTo(540, 1020, 230, 830);
  }); // orna
  shape("#BD7549", () => g.ellipse(540, 455, 148, 178, 0, 0, 7)); // face
  shape("#24141F", () => {
    g.moveTo(385, 440);
    g.quadraticCurveTo(400, 250, 560, 262);
    g.quadraticCurveTo(700, 270, 695, 440);
    g.quadraticCurveTo(640, 370, 560, 335);
    g.quadraticCurveTo(470, 400, 385, 440);
  }); // fringe
  shape("#C2185B", () => g.arc(540, 392, 11, 0, 7)); // tip
  shape("#24141F", () => {
    g.ellipse(482, 460, 13, 16, 0, 0, 7);
    g.ellipse(598, 460, 13, 16, 0, 0, 7);
  });
  g.lineCap = "round";
  g.lineWidth = 11;
  g.strokeStyle = "#24141F";
  g.beginPath();
  g.moveTo(455, 420);
  g.quadraticCurveTo(482, 404, 508, 420);
  g.moveTo(572, 420);
  g.quadraticCurveTo(598, 404, 625, 420);
  g.stroke();
  shape("#fff", () => {
    g.moveTo(482, 528);
    g.quadraticCurveTo(540, 604, 598, 528);
    g.closePath();
  }); // smile
}
