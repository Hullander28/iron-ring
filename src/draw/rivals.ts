import { fighterSrc, getArt } from "../art";
import { getUpRise, isHeavySwing, knockdownFall, rivalSwingProgress, swingPathFor, type RivalOutcome } from "../game/anim";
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
  gassed = false,
  portrait = false,
  viewW = 0,
): void {
  const img = getArt(fighterSrc(rival.id));
  if (!img) return;

  const aspect = img.naturalWidth / img.naturalHeight;
  const baseH = height;
  const baseW = baseH * aspect;
  const bounceHz = rival.id === "zippy" || rival.id === "ruby" ? 10.5 : 5.6;
  const idle = pose === "idle" || pose === "guard";
  const bounce = idle ? Math.sin(t * (gassed ? 11 : bounceHz)) * (gassed ? 11 : rival.id === "zippy" ? 10 : 5) : 0;
  const breath = idle ? 1 + Math.sin(t * (gassed ? 9 : 3.4)) * (gassed ? 0.05 : 0.025) : 1;
  const squash = idle ? 1 - Math.sin(t * (gassed ? 9 : 3.4)) * (gassed ? 0.06 : 0.03) : 1;

  let dx = x + sideShift;
  let dy = feetY + bounce;
  let rot = 0;
  let sx = breath;
  let sy = squash;
  let flash = 0;

  if (pose === "tell") {
    const pull = Math.min(1, poseT * 5.2);
    const side = attack?.side === "right" ? 1 : attack?.side === "left" ? -1 : 0;
    const low = attack?.height === "low";
    dx += side * (16 + pull * 28) + 8 + pull * 10;
    dy += (low ? 18 : 6) + pull * (low ? 18 : 10);
    rot = side * (0.22 + pull * 0.3) + 0.08;
    sx = 0.84 - pull * 0.08;
    sy = 1.12 + pull * 0.1;
  } else if (pose === "attack") {
    const prog = rivalSwingProgress(poseT);
    const heavy = isHeavySwing(attack);
    const path = swingPathFor(attack);
    const lunge = prog.swing;
    const drop = portrait ? 1 : 0.25;
    dx -= 22 + lunge * (heavy ? 72 : 58);
    dy += (portrait ? 10 : -6) + lunge * (path === "overhead" ? 8 : path === "body" || path === "uppercut" ? 22 : 16) * drop;
    rot = (attack?.side === "right" ? -1 : 1) * (0.18 + lunge * 0.34);
    if (prog.follow > 0) {
      dx += prog.follow * 28;
      dy -= portrait ? prog.follow * 16 : prog.follow * 6;
      rot *= 1 - prog.follow * 0.45;
    }
    if (outcome === "dodge" && prog.follow > 0) rot += 0.34 * prog.follow;
    if (outcome === "block" && prog.follow > 0) dx += 16 * prog.follow;
    sx = 1.16 + lunge * (heavy ? 0.34 : 0.26);
    sy = 1.12 + lunge * (heavy ? 0.28 : 0.2);
  } else if (pose === "hit") {
    const snap = Math.min(1, poseT * 9);
    dx += 28 + snap * 26;
    dy += 6 + snap * 8;
    rot = 0.2 + snap * 0.22;
    sx = 1.08;
    sy = 0.88;
    flash = 1;
  } else if (pose === "stun") {
    dx += Math.sin(t * 16) * 7;
    rot = Math.sin(t * 14) * 0.08;
  } else if (pose === "dazed") {
    const rise = getUpRise(poseT);
    if (rise < 1) {
      dx += (1 - rise) * (portrait ? 22 : -28);
      dy += (1 - rise) * 6;
      rot = -(1 - rise) * (Math.PI / 2);
    } else {
      dx += Math.sin(t * 16) * 7;
      rot = Math.sin(t * 14) * 0.08;
    }
  } else if (pose === "knockdown") {
    const kd = knockdownFall(poseT);
    dx -= kd.reel * 8;
    dx += kd.fall * (portrait ? 22 : -28);
    dy += kd.reel * 8 + kd.fall * 4;
    rot = -kd.reel * 0.24 * (1 - kd.fall) - kd.fall * (Math.PI / 2);
    sx = 1.04;
    sy = 0.94;
  } else if (pose === "victory") {
    dy -= 10 + Math.abs(Math.sin(t * 6)) * 8;
  }

  if (gassed && pose !== "knockdown" && pose !== "victory") {
    dy += 12 + Math.sin(t * 10) * 6;
    sy *= 0.93;
    sx *= 1.04;
    rot += 0.06 + Math.sin(t * 7) * 0.03;
  }

  const laidAmt =
    pose === "knockdown" ? knockdownFall(poseT).fall : pose === "dazed" ? 1 - getUpRise(poseT) : 0;
  const laid = laidAmt > 0.02;
  if (laid && viewW > 0) {
    const half = Math.max(baseW, baseH) * 0.52;
    dx = Math.max(half + 8, Math.min(viewW - half - 8, dx));
  }

  const shadowRx = laid ? baseW * 0.38 + laidAmt * (baseH * 0.58 - baseW * 0.38) : baseW * 0.38;
  const shadowRy = laid ? 12 + laidAmt * 7 : 14;
  drawGroundShadow(ctx, laid ? dx : x + sideShift, feetY + 3, shadowRx, shadowRy);

  if (pose === "attack") {
    const prog = rivalSwingProgress(poseT);
    drawRadialSpeedLines(ctx, dx, dy - baseH * 0.52, baseW, rival.look.accent, prog.swing);
    const trail = [
      { ox: 28 + prog.swing * 22, oy: portrait ? 10 : 6, a: 0.34 },
      { ox: 50 + prog.swing * 28, oy: portrait ? 18 : 12, a: 0.2 },
      { ox: 72 + prog.swing * 32, oy: portrait ? 26 : 18, a: 0.11 },
    ];
    for (const g of trail) {
      ctx.save();
      ctx.globalAlpha = g.a;
      ctx.translate(dx + g.ox, dy + g.oy);
      ctx.rotate(rot + 0.04);
      ctx.scale(sx * 0.98, sy * 0.98);
      ctx.filter = `brightness(1.25) saturate(1.45)`;
      ctx.drawImage(img, -baseW / 2, -baseH, baseW, baseH);
      ctx.restore();
    }
  }
  if (pose === "knockdown") drawDust(ctx, dx, feetY, t, poseT);

  const halfExtentY = laid
    ? Math.abs(baseW * 0.5 * sx * Math.sin(rot)) + Math.abs(baseH * 0.5 * sy * Math.cos(rot))
    : baseH * 0.5;
  const standCy = dy - baseH * 0.5;
  // Standing art is inset from the sprite edge, so rest the torso on the mat.
  const floorCy = feetY - halfExtentY + baseW * 0.2;
  const laidCy = standCy + (floorCy - standCy) * laidAmt;
  const bodyHalf = halfExtentY;

  ctx.save();
  if (laid) {
    ctx.translate(dx, laidCy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -baseW / 2, -baseH * 0.5, baseW, baseH);
  } else {
    ctx.translate(dx, dy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    if (flash > 0) ctx.filter = "brightness(2.4) saturate(0.15)";
    else if (gassed) ctx.filter = "saturate(0.58) brightness(0.88) hue-rotate(14deg)";
    ctx.drawImage(img, -baseW / 2, -baseH, baseW, baseH);
    ctx.filter = "none";
  }
  ctx.restore();

  if (pose === "tell" && attack && !attack.feint) {
    const gleamX = dx + (attack.side === "left" ? -baseW * 0.32 : attack.side === "right" ? baseW * 0.32 : 0);
    const gleamY = dy - baseH * (attack.height === "low" ? 0.32 : attack.height === "overhead" ? 0.84 : 0.64);
    const gleamR = Math.max(14, baseH * 0.07) + tellFlash * baseH * 0.035;
    drawGleam(ctx, gleamX, gleamY, gleamR, "#ffe14a", t);
    starBurst(ctx, gleamX, gleamY - baseH * 0.03, gleamR * 0.72, "#fff4b0", 8);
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

  if (pose === "stun" || (pose === "dazed" && getUpRise(poseT) >= 1)) {
    drawDazedStars(ctx, dx, dy - baseH - 8, t);
  }
  if (pose === "knockdown" && poseT > 0.42) {
    drawDazedStars(ctx, dx - baseH * 0.28, laidCy - bodyHalf - 6, t);
  }
  if (pose === "dazed" && getUpRise(poseT) < 1) {
    drawDazedStars(ctx, dx - baseH * 0.22, laidCy - bodyHalf - 4, t);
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
  ctx.fillStyle = "rgba(8, 6, 12, 0.46)";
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

function drawRadialSpeedLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  swing: number,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.28 + swing * 0.35;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const a = -2.5 + i * 0.28;
    const inner = w * 0.18;
    const outer = w * (0.42 + swing * 0.18);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner * 0.7);
    ctx.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer * 0.7);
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
  const life = Math.max(0, 1 - Math.max(0, poseT - 0.32) * 0.65);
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
