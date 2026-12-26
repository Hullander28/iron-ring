import { arenaSrc, getArt } from "../art";

export interface ArenaView {
  portrait: boolean;
  compact: boolean;
}

export function arenaView(w: number, h: number): ArenaView {
  return {
    portrait: h > w * 1.05,
    compact: h <= w * 1.05 && h < 520,
  };
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: 1 | 2 | 3 | 4,
  swayX: number,
  swayY: number,
): void {
  const img = getArt(arenaSrc(circuit));
  ctx.fillStyle = "#0b0b10";
  ctx.fillRect(0, 0, w, h);
  if (!img) return;

  const view = arenaView(w, h);
  const focusX = 0.5;
  const focusY = view.portrait ? 0.64 : view.compact ? 0.6 : 0.54;
  drawCover(ctx, img, w, h, focusX, focusY, swayX, swayY);
}

export function drawSpotlightPulse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  circuit: 1 | 2 | 3 | 4,
): void {
  const pulse = 0.1 + Math.sin(t * 2.4) * 0.05;
  const warm = circuit === 1 || circuit === 4;
  const color = warm ? `rgba(255, 214, 120, ${pulse})` : `rgba(180, 220, 255, ${pulse})`;
  const spots = [w * 0.22, w * 0.5, w * 0.78];
  for (const x of spots) {
    const g = ctx.createRadialGradient(x, h * 0.02, 8, x, h * 0.18, h * 0.42);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.7);
  }
}

export function drawVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strength: number,
): void {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.48, h * 0.18, w * 0.5, h * 0.5, h * 0.78);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(4, 2, 10, ${0.28 + strength * 0.5})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawHazardMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 10) * 0.08);
  ctx.fillStyle = "rgba(255, 90, 26, 0.72)";
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe14a";
  ctx.font = "900 22px Bangers, Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 0, 1);
  ctx.restore();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  focusX: number,
  focusY: number,
  swayX: number,
  swayY: number,
): void {
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let dw: number;
  let dh: number;
  if (cr > ir) {
    dw = w;
    dh = w / ir;
  } else {
    dh = h;
    dw = h * ir;
  }
  const overscan = 18;
  dw += overscan * 2;
  dh += overscan * 2;
  const dx = (w - dw) * focusX + swayX;
  const dy = (h - dh) * focusY + swayY;
  ctx.drawImage(img, dx, dy, dw, dh);
}
