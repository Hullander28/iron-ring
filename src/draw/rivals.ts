import { fighterSrc, getArt } from "../art";
import { isHeavySwing, rivalSwingProgress, swingPathFor, type RivalOutcome } from "../game/anim";
import type { AttackDef, Pose, Rival } from "../types";
import { starBurst } from "./primitives";

export function drawRivalSprite(
  ctx: CanvasRenderingContext2D,
  rival: Rival,
  x: number,
  feetY: number,
  height: number,
  pose: Pose,
  poseT: number,
  t: number,
  tellFlash: number,
  sideShift: number,
  attack: AttackDef | null,
  outcome: RivalOutcome | null = null,
): void {
  const img = getArt(fighterSrc(rival.id));
  if (!img) return;

  const aspect = img.naturalWidth / img.naturalHeight;
  const baseH = height;
  const baseW = baseH * aspect;
  const bounceHz = rival.id === "zippy" || rival.id === "ruby" ? 10.5 : 5.6;
  const idle = pose === "idle" || pose === "guard";
  const bounce = idle ? Math.sin(t * bounceHz) * (rival.id === "zippy" ? 10 : 5) : 0;
  const breath = idle ? 1 + Math.sin(t * 3.4) * 0.025 : 1;
  const squash = idle ? 1 - Math.sin(t * 3.4) * 0.03 : 1;

  let dx = x + sideShift;
  let dy = feetY + bounce;
  let rot = 0;
  let sx = breath;
  let sy = squash;
  let flash = 0;

  if (pose === "tell") {
    const pull = Math.min(1, poseT * 6);
    const side = attack?.side === "right" ? 1 : attack?.side === "left" ? -1 : 0;
    const low = attack?.height === "low";
    dx += side * (8 + pull * 14) - 6;
    dy += (low ? 14 : 6) + pull * (low ? 10 : 4);
    rot = side * (0.12 + pull * 0.16) - 0.04;
    sx = 0.94 - pull * 0.04;
    sy = 1.05 + pull * 0.04;
  } else if (pose === "attack") {
    const prog = rivalSwingProgress(poseT);
    const heavy = isHeavySwing(attack);
    const path = swingPathFor(attack);
    const lunge = prog.swing;
    dx -= 10 + lunge * (heavy ? 28 : 20);
    dy -= 8 + lunge * (path === "overhead" ? 22 : 14);
    rot = (attack?.side === "right" ? -1 : 1) * (0.08 + lunge * 0.14);
    if (outcome === "dodge" && prog.follow > 0) rot += 0.18 * prog.follow;
    sx = 1.08 + lunge * (heavy ? 0.22 : 0.16);
    sy = 1.08 + lunge * (heavy ? 0.2 : 0.14);
  } else if (pose === "hit") {
    dx += 22;
    dy += 4;
    rot = 0.16;
    flash = 1;
  } else if (pose === "stun" || pose === "dazed") {
    dx += Math.sin(t * 16) * 7;
    rot = Math.sin(t * 14) * 0.08;
  } else if (pose === "knockdown") {
    const tumble = Math.min(1, poseT * 3.2);
    rot = tumble * 1.22;
    dy += tumble * 18;
    dx += tumble * 26;
    sx = 1.04;
    sy = 0.92;
  } else if (pose === "victory") {
    dy -= 10 + Math.abs(Math.sin(t * 6)) * 8;
  }

  drawGroundShadow(ctx, x + sideShift, feetY + 4, baseW * 0.38, pose === "knockdown" ? 10 : 14);

  if (pose === "attack") drawMotionStreaks(ctx, dx, dy - baseH * 0.55, baseW, t);
  if (pose === "knockdown") drawDust(ctx, dx, feetY, t, poseT);

  ctx.save();
  ctx.translate(dx, dy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  if (flash > 0) ctx.filter = "brightness(2.4) saturate(0.15)";
  ctx.drawImage(img, -baseW / 2, -baseH, baseW, baseH);
  ctx.filter = "none";
  ctx.restore();

  if (pose === "tell" && attack && !attack.feint) {
    const gleamX = dx + (attack.side === "left" ? -baseW * 0.3 : attack.side === "right" ? baseW * 0.3 : 0);
    const gleamY = dy - baseH * (attack.height === "low" ? 0.34 : attack.height === "overhead" ? 0.82 : 0.62);
    const gleamR = Math.max(12, baseH * 0.06) + tellFlash * baseH * 0.03;
    drawGleam(ctx, gleamX, gleamY, gleamR, rival.tellColor, t);
    starBurst(ctx, gleamX, gleamY - baseH * 0.04, gleamR * 0.78, rival.tellColor, 8);
  } else if (pose === "tell" && attack?.feint) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    starBurst(ctx, dx + baseW * 0.22, dy - baseH * 0.58, Math.max(9, baseH * 0.04), "#c8c8c8", 8);
    ctx.restore();
  }

  if (pose === "hit") {
    starBurst(ctx, dx - 10, dy - baseH * 0.58, Math.max(14, baseH * 0.07), "#ffe14a", 10);
    starBurst(ctx, dx + 18, dy - baseH * 0.48, Math.max(10, baseH * 0.045), "#fff4c8", 8);
    drawSweat(ctx, dx, dy - baseH * 0.78, t);
  }

  if (pose === "stun" || pose === "dazed") {
    drawDazedStars(ctx, dx, dy - baseH - 8, t);
  }
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  ctx.save();
  ctx.fillStyle = "rgba(8, 6, 12, 0.38)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGleam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  t: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 2.2);
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#fff8d0";
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMotionStreaks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  t: number,
): void {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const yy = y - 30 + i * 16 + Math.sin(t * 20 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.42, yy);
    ctx.lineTo(x + w * 0.72, yy - 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSweat(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.fillStyle = "#9ad8ff";
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const px = x - 24 + i * 16;
    const py = y + ((t * 80 + i * 13) % 28);
    ctx.beginPath();
    ctx.ellipse(px, py, 3.2, 5.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawDazedStars(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + (i * Math.PI * 2) / 3;
    starBurst(ctx, x + Math.cos(a) * 26, y + Math.sin(a) * 10, 9, i === 1 ? "#fff4c8" : "#ffe14a", 5);
  }
}

function drawDust(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  poseT: number,
): void {
  const life = Math.max(0, 1 - poseT * 0.8);
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.55 * life;
  ctx.fillStyle = "#d8c8a0";
  for (let i = 0; i < 6; i++) {
    const px = x - 30 + i * 12 + Math.sin(t * 8 + i) * 4;
    const py = y - 6 - (1 - life) * 16 - (i % 3) * 4;
    ctx.beginPath();
    ctx.ellipse(px, py, 10 + i, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
