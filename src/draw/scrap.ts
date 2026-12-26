import type { GearLook, Pose } from "../types";
import { ellipse, poly, roundRect, shadeBand } from "./primitives";

export function drawScrap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  pose: Pose,
  t: number,
  gear: GearLook,
  alpha = 0.9,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  const bounce = pose === "idle" || pose === "guard" ? Math.sin(t * 6) * 3 : 0;
  ctx.translate(0, bounce);
  if (pose === "dodgeL") ctx.translate(-34, 4);
  if (pose === "dodgeR") ctx.translate(34, 4);
  if (pose === "duck") {
    ctx.translate(0, 28);
    ctx.scale(1.05, 0.82);
  }
  if (pose === "knockdown" || pose === "dazed") ctx.rotate(-1.2);
  if (pose === "hit") ctx.translate(-10, 6);
  if (pose === "victory") ctx.translate(0, -8);

  const punchL = pose === "punchL" || pose === "body";
  const punchR = pose === "punchR" || pose === "super";
  const blocking = pose === "block" || pose === "blockLow";

  // legs
  ellipse(ctx, -18, 92, 14, 28, "#e0a070", 5);
  ellipse(ctx, 18, 92, 14, 28, "#e0a070", 5);
  ellipse(ctx, -18, 112, 16, 12, gear.boots, 4);
  ellipse(ctx, 18, 112, 16, 12, gear.boots, 4);
  shadeBand(ctx, -18, 112, 16, 12, "#1a1210");

  // trunks + tank
  roundRect(ctx, -32, 48, 64, 40, 12, gear.trunks, 5);
  shadeBand(ctx, 0, 68, 30, 18, "#0b0b10");
  roundRect(ctx, -30, 4, 60, 52, 14, gear.tank, 5);
  shadeBand(ctx, 10, 30, 24, 24, gear.tankShade);
  poly(ctx, [0, 16, 10, 30, 0, 44, -10, 30], "#f4f4f4", 3);
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 30);
  ctx.lineTo(8, 30);
  ctx.stroke();

  // arms from behind
  const lArmX = blocking ? -12 : punchL ? -4 : -40;
  const rArmX = blocking ? 12 : punchR ? 22 : 40;
  const armY = pose === "super" ? -28 : blocking ? 0 : punchL || punchR ? -10 : 18;
  ellipse(ctx, lArmX, armY + 14, 12, 26, "#e0a070", 4, punchL ? 0.7 : 0.25);
  ellipse(ctx, rArmX, armY + 14, 12, 26, "#e0a070", 4, punchR ? -0.9 : -0.25);
  ellipse(ctx, lArmX, armY + 34, 9, 7, gear.wraps, 3);
  ellipse(ctx, rArmX, armY + 34, 9, 7, gear.wraps, 3);
  const lgx = punchL ? 10 : lArmX;
  const lgy = punchL ? -14 : armY - 6;
  const rgx = punchR ? 34 : rArmX;
  const rgy = pose === "super" ? -56 : punchR ? -16 : armY - 6;
  ellipse(ctx, lgx, lgy, 18, 16, gear.gloves, 5);
  ellipse(ctx, rgx, rgy, 18, 16, gear.gloves, 5);
  shadeBand(ctx, rgx, rgy, 18, 16, gear.gloveShade);
  shadeBand(ctx, lgx, lgy, 18, 16, gear.gloveShade);

  // head from behind
  ellipse(ctx, 0, -22, 24, 26, "#e0a070", 5);
  shadeBand(ctx, 8, -22, 16, 20, "#c88850");
  poly(ctx, [-22, -30, -14, -58, -2, -40, 8, -62, 20, -34, 24, -28, 10, -24, -12, -24], "#3a2418", 5);
  roundRect(ctx, -24, -34, 48, 12, 4, gear.bandana, 4);
  poly(ctx, [18, -30, 46, -12, 36, -4, 18, -20], gear.bandana, 4);
  poly(ctx, [20, -24, 50, 10, 38, 16, 18, -14], gear.bandana, 4);

  if (pose === "super") {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#ff8a1f";
    ctx.beginPath();
    ctx.arc(36, -62, 20 + Math.sin(t * 20) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (pose === "victory") {
    ellipse(ctx, -28, -40, 16, 14, gear.gloves, 4);
    ellipse(ctx, 28, -40, 16, 14, gear.gloves, 4);
  }
  ctx.restore();
}
