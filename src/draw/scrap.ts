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
  alpha = 0.82,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  const bounce = pose === "idle" || pose === "guard" ? Math.sin(t * 7) * 4 : 0;
  ctx.translate(0, bounce);
  if (pose === "dodgeL") ctx.translate(-46, 8);
  if (pose === "dodgeR") ctx.translate(42, 6);
  if (pose === "duck") {
    ctx.translate(0, 36);
    ctx.scale(1.08, 0.78);
  }
  if (pose === "knockdown" || pose === "dazed") {
    ctx.rotate(-0.95);
    ctx.translate(-20, 30);
  }
  if (pose === "hit") ctx.translate(-16, 10);
  if (pose === "victory") ctx.translate(0, -12);

  const punchL = pose === "punchL" || pose === "body";
  const punchR = pose === "punchR" || pose === "super";
  const blocking = pose === "block" || pose === "blockLow";
  const low = pose === "blockLow" || pose === "body";

  // far leg / near leg, cropped by the camera
  ellipse(ctx, -28, 118, 18, 42, "#d49262", 6);
  ellipse(ctx, 26, 124, 20, 46, "#e0a070", 6);
  shadeBand(ctx, 34, 124, 14, 36, "#c88850");
  roundRect(ctx, -48, 148, 40, 28, 8, gear.boots, 5);
  roundRect(ctx, 8, 156, 44, 30, 8, gear.boots, 5);
  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(-42, 156, 28, 5);
  ctx.fillRect(14, 164, 32, 5);

  // trunks
  roundRect(ctx, -46, 62, 92, 58, 16, gear.trunks, 6);
  shadeBand(ctx, 18, 96, 28, 22, "#0b0b10");
  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(-40, 78, 80, 6);

  // tank and muscular back
  poly(ctx, [-52, 8, -58, 70, 58, 70, 52, 8, 36, -8, -36, -8], gear.tank, 6);
  shadeBand(ctx, 22, 36, 30, 34, gear.tankShade);
  ellipse(ctx, -34, 28, 16, 22, gear.tank, 4);
  ellipse(ctx, 36, 30, 16, 22, gear.tankShade, 4);
  poly(ctx, [0, 10, 16, 34, 0, 58, -16, 34], "#f7f7f7", 4);
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 34);
  ctx.lineTo(10, 34);
  ctx.stroke();

  // arms from behind, guard high
  const guardY = blocking ? (low ? 28 : -8) : 8;
  const lShoulder = punchL ? -8 : -58;
  const rShoulder = punchR ? 18 : 62;
  ellipse(ctx, lShoulder, guardY + 28, 16, 36, "#e0a070", 5, punchL ? 0.9 : 0.35);
  ellipse(ctx, rShoulder, (pose === "super" ? -36 : guardY) + 24, 17, 38, "#e0a070", 5, punchR ? -1.05 : -0.3);
  shadeBand(ctx, rShoulder + 4, guardY + 24, 12, 28, "#c88850");

  const lgx = punchL ? 28 : blocking ? -22 : -62;
  const lgy = punchL ? (low ? 36 : -28) : blocking ? guardY - 18 : -8;
  const rgx = punchR ? 70 : blocking ? 24 : 66;
  const rgy = pose === "super" ? -92 : punchR ? (low ? 28 : -36) : blocking ? guardY - 20 : -12;
  drawGlove(ctx, lgx, lgy, gear, -0.4);
  drawGlove(ctx, rgx, rgy, gear, 0.35);

  // head from behind, turned slightly toward the rival
  ellipse(ctx, 6, -42, 34, 38, "#e0a070", 6);
  shadeBand(ctx, 18, -40, 20, 28, "#c88850");
  ellipse(ctx, 28, -36, 8, 12, "#e0a070", 4);
  poly(
    ctx,
    [-28, -52, -22, -92, -8, -70, 4, -104, 18, -74, 32, -98, 40, -58, 28, -48, -16, -46],
    "#3a2418",
    6,
  );
  poly(ctx, [-8, -78, 2, -100, 10, -76], "#5a3a24", 3);
  roundRect(ctx, -28, -58, 68, 16, 5, gear.bandana, 5);
  const tail = Math.sin(t * 5) * 5;
  poly(ctx, [-30, -50, -62, -28 + tail, -50, -16 + tail, -26, -40], gear.bandana, 5);
  poly(ctx, [-28, -44, -70, 2 + tail, -54, 12 + tail, -24, -34], gear.bandana, 5);

  if (pose === "super") {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#ff8a1f";
    ctx.beginPath();
    ctx.arc(86, -108, 26 + Math.sin(t * 22) * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#ffe14a";
    ctx.beginPath();
    ctx.arc(86, -108, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pose === "victory") {
    ellipse(ctx, -48, -78, 24, 20, gear.gloves, 5);
    ellipse(ctx, 52, -82, 24, 20, gear.gloves, 5);
  }
  if (pose === "dazed" || pose === "stun") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffe14a";
    ctx.font = "900 28px Bangers, Impact, sans-serif";
    ctx.fillText("★", -18, -96);
    ctx.fillText("★", 16, -108);
  }
  ctx.restore();
}

function drawGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gear: GearLook,
  rot: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ellipse(ctx, 0, 16, 11, 8, gear.wraps, 3);
  roundRect(ctx, -20, -18, 40, 34, 14, gear.gloves, 5);
  shadeBand(ctx, 8, -2, 14, 14, gear.gloveShade);
  ellipse(ctx, -16, 2, 9, 8, gear.gloves, 4);
  ctx.restore();
}
