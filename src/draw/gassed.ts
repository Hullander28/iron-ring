import { comicText } from "./primitives";

export function drawGassedFx(
  ctx: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  height: number,
  t: number,
  label: string,
  tint: string,
): void {
  const headY = feetY - height * 0.92;
  ctx.save();
  ctx.fillStyle = "rgba(40, 70, 110, 0.16)";
  ctx.beginPath();
  ctx.ellipse(x, feetY - height * 0.48, height * 0.28, height * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawPantClouds(ctx, x + height * 0.16, headY + height * 0.18, t);
  drawTiredSweat(ctx, x, headY + 6, t);
  comicText(ctx, label, x, headY - 10, Math.max(16, height * 0.09), tint, -0.08);
}

function drawPantClouds(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const life = (t * 1.6 + i * 0.33) % 1;
    const px = x + life * 18;
    const py = y - life * 16;
    ctx.globalAlpha = 0.55 * (1 - life);
    ctx.fillStyle = "#e8f4ff";
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, 7 + life * 6, 5 + life * 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawTiredSweat(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.fillStyle = "#9ad8ff";
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const px = x - 28 + i * 14;
    const py = y + ((t * 92 + i * 11) % 34);
    ctx.beginPath();
    ctx.ellipse(px, py, 3.4, 5.6, 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
