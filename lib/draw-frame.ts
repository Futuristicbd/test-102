/** The built-in frame maker: draws a frame with a transparent window for the photo. */
export const STYLES = ["fade", "border", "ring", "arch", "diagonal"] as const;
export type FrameDesign = {
  style: (typeof STYLES)[number];
  main: string;
  accent: string;
  title: string;
  sub: string;
  logo?: CanvasImageSource & { width: number; height: number };
};

/** Every frame is one of these two sizes. */
export const WIDTH = 1080;
export const HEIGHT = { square: 1080, portrait: 1350 } as const;
export type Shape = keyof typeof HEIGHT;
export const shapeOf = (width: number, height: number): Shape | null =>
  Math.abs(width / height - 1) < 0.02 ? "square" : Math.abs(width / height - 0.8) < 0.016 ? "portrait" : null;

const FONT = '"Anek Bangla Variable", sans-serif';
const W = WIDTH;

/** Canvas doesn't wait for web fonts by itself. */
export const loadFrameFont = () => document.fonts.load(`700 80px ${FONT}`, "অA");

/** White or ink, whichever reads better on the chosen colour. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#12172b" : "#ffffff";
}

function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, size: number, weight: number) {
  if (!s) return;
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(s).width > max && (size -= 2) > 22);
  g.fillText(s, x, y, max);
}

/** Draws on a canvas that is WIDTH wide and HEIGHT[shape] high. */
export function drawFrame(g: CanvasRenderingContext2D, d: FrameDesign, shape: Shape) {
  const H = HEIGHT[shape];
  const tall = shape === "portrait";
  g.save();
  g.clearRect(0, 0, W, H);
  g.textBaseline = "middle";
  g.lineJoin = "round";

  /** Fills the frame with the main colour and cuts the window out of it. */
  const cut = (path: () => void) => {
    g.fillStyle = d.main;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    path();
    g.fill();
    g.globalCompositeOperation = "source-over";
  };
  const line = (width: number, path: () => void) => {
    g.strokeStyle = d.accent;
    g.lineWidth = width;
    g.beginPath();
    path();
    g.stroke();
  };
  /** Title and small text around a middle line, so one line alone still sits centred. */
  const words = (align: "left" | "center", x: number, middle: number, max: number) => {
    g.textAlign = align;
    g.fillStyle = textOn(d.main);
    text(g, d.title, x, d.sub ? middle - 26 : middle + 4, max, 80, 700);
    g.globalAlpha = 0.85;
    text(g, d.sub, x, middle + 46, max, 38, 500);
    g.globalAlpha = 1;
  };
  let logo = { x: W - 116, y: 116 };

  if (d.style === "fade") {
    const top = H - 470;
    const fade = g.createLinearGradient(0, top, 0, H);
    for (const [at, alpha] of [[0, "00"], [0.3, "59"], [0.58, "d9"], [0.75, "ff"], [1, "ff"]] as const) fade.addColorStop(at, d.main + alpha);
    g.fillStyle = fade;
    g.fillRect(0, top, W, H - top);
    g.fillStyle = d.accent;
    g.fillRect(72, H - (d.sub ? 246 : 226), 88, 10);
    words("left", 72, H - 126, W - 144);
  } else if (d.style === "border") {
    const bottom = H - 206;
    cut(() => g.rect(40, 40, W - 80, bottom - 40));
    g.fillStyle = d.accent;
    g.fillRect(40, bottom, W - 80, 10);
    words("left", 44, H - 98, W - 88);
    logo = { x: W - 148, y: 148 };
  } else if (d.style === "ring") {
    const r = tall ? 462 : 400;
    const cy = tall ? 540 : 444;
    cut(() => g.arc(W / 2, cy, r, 0, 7));
    line(8, () => g.arc(W / 2, cy, r + 22, 0, 7));
    words("center", W / 2, tall ? H - 172 : H - 108, W - 140);
    logo = { x: W - 122, y: 122 };
  } else if (d.style === "arch") {
    const arch = (m: number) => () => {
      const base = H - 220 - m;
      const spring = tall ? 520 : 420;
      g.moveTo(m, base);
      g.lineTo(m, spring);
      g.bezierCurveTo(m, spring - 190, W / 2 - 130, 180 + m * 0.4, W / 2, m);
      g.bezierCurveTo(W / 2 + 130, 180 + m * 0.4, W - m, spring - 190, W - m, spring);
      g.lineTo(W - m, base);
      g.closePath();
    };
    cut(arch(78));
    line(5, arch(52));
    words("center", W / 2, H - 134, W - 160);
    logo = { x: W - 104, y: 104 };
  } else {
    const slab = (color: string, left: number, right: number) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, left);
      g.lineTo(W, right);
      g.lineTo(W, H);
      g.lineTo(0, H);
      g.fill();
    };
    slab(d.accent, H - 236, H - 366);
    slab(d.main, H - 216, H - 330);
    words("left", 64, H - 112, W - 128);
  }

  if (d.logo) {
    const R = 76;
    const fit = (R * 2 * 0.72) / Math.max(d.logo.width, d.logo.height);
    const [w, h] = [d.logo.width * fit, d.logo.height * fit];
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(logo.x, logo.y, R, 0, 7);
    g.fill();
    g.drawImage(d.logo, logo.x - w / 2, logo.y - h / 2, w, h);
  }
  g.restore();
}
