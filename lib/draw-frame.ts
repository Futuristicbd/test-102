/** The built-in frame maker: draws a 1080×1080 frame with a transparent window for the photo. */
export const STYLES = ["ribbon", "ring", "arch", "corner", "wave"] as const;
export type FrameDesign = {
  style: (typeof STYLES)[number];
  main: string;
  accent: string;
  title: string;
  sub: string;
  logo?: CanvasImageSource & { width: number; height: number };
};

const S = 1080;
const FONT = '"Anek Bangla Variable", sans-serif';

/** Canvas doesn't wait for web fonts by itself. */
export const loadFrameFont = () => document.fonts.load(`700 80px ${FONT}`, "অA");

function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, size: number, weight: number) {
  if (!s) return;
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(s).width > max && (size -= 2) > 22);
  g.fillText(s, x, y, max);
}

/** Marigold garland: a string of small scalloped flowers along a line. */
function garland(g: CanvasRenderingContext2D, at: (t: number) => [number, number], n: number, r: number) {
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i / (n - 1));
    g.beginPath();
    for (let a = 0; a < 8; a++) {
      const t = (a * Math.PI) / 4;
      g.moveTo(x, y);
      g.arc(x + Math.cos(t) * r * 0.6, y + Math.sin(t) * r * 0.6, r * 0.48, 0, 7);
    }
    g.fill();
  }
}

export function drawFrame(g: CanvasRenderingContext2D, d: FrameDesign) {
  g.save();
  g.clearRect(0, 0, S, S);
  g.textAlign = "center";
  g.textBaseline = "middle";

  // Cover everything in the main colour, then cut the window out of it.
  const cut = (path: () => void) => {
    g.fillStyle = d.main;
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    path();
    g.fill();
    g.globalCompositeOperation = "source-over";
  };
  let titleY = 925;
  let subY = 1005;

  if (d.style === "ribbon") {
    cut(() => g.roundRect(44, 44, 992, 780, 28));
    g.fillStyle = d.accent;
    garland(g, (t) => [44 + t * 992, 842], 27, 19);
    titleY = 938;
    subY = 1020;
  } else if (d.style === "ring") {
    cut(() => g.arc(540, 442, 396, 0, 7));
    g.fillStyle = d.accent;
    garland(g, (t) => [540 + Math.cos(t * Math.PI * 2) * 412, 442 + Math.sin(t * Math.PI * 2) * 412], 61, 22);
    titleY = 938;
    subY = 1016;
  } else if (d.style === "arch") {
    const arch = (m: number) => () => {
      g.moveTo(m, 850 - (m - 90) * 0.4);
      g.lineTo(m, 400);
      g.bezierCurveTo(m, 200, 400, 190, 540, 40 + (m - 90));
      g.bezierCurveTo(680, 190, S - m, 200, S - m, 400);
      g.lineTo(S - m, 850 - (m - 90) * 0.4);
      g.closePath();
    };
    cut(arch(90));
    g.strokeStyle = d.accent;
    g.lineWidth = 12;
    g.beginPath();
    arch(66)();
    g.stroke();
    titleY = 936;
    subY = 1014;
  } else if (d.style === "corner") {
    const wedge = (color: string, points: number[]) => {
      g.fillStyle = color;
      g.beginPath();
      for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
      g.fill();
    };
    wedge(d.accent, [0, 0, 390, 0, 0, 390]);
    wedge(d.main, [0, 0, 330, 0, 0, 330]);
    wedge(d.accent, [0, 740, 1080, 830, 1080, 1080, 0, 1080]);
    wedge(d.main, [0, 772, 1080, 862, 1080, 1080, 0, 1080]);
    titleY = 944;
    subY = 1022;
  } else {
    const wave = (color: string, y: number) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(300, y - 130, 620, y + 130, S, y - 40);
      g.lineTo(S, S);
      g.lineTo(0, S);
      g.fill();
    };
    wave(d.accent, 800);
    wave(d.main, 840);
    g.strokeStyle = d.main;
    g.lineWidth = 36;
    g.strokeRect(18, 18, S - 36, S - 36);
    titleY = 940;
    subY = 1014;
  }

  g.fillStyle = "#fff";
  text(g, d.title, 540, d.sub ? titleY : (titleY + subY) / 2 - 8, 960, 84, 700);
  text(g, d.sub, 540, subY, 900, 44, 500);
  if (d.logo) {
    const k = Math.min(150 / d.logo.width, 150 / d.logo.height);
    const [w, h] = [d.logo.width * k, d.logo.height * k];
    const [cx, cy] = d.style === "corner" ? [105, 105] : [955, 125];
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(cx, cy, 92, 0, 7);
    g.fill();
    const s = 0.78; // keep square logos inside the circle
    g.drawImage(d.logo, cx - (w * s) / 2, cy - (h * s) / 2, w * s, h * s);
  }
  g.restore();
}
