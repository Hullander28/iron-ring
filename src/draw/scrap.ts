import { getArt, scrapSrc, type ScrapSprite } from "../art";
import { getUpRise, knockdownFall, scrapPoseKind, scrapSwingProgress } from "../game/anim";
import type { GearLook, Pose } from "../types";
import { starBurst } from "./primitives";

export function scrapSpriteForPose(pose: Pose, poseT = 1): ScrapSprite {
  const kind = scrapPoseKind(pose);
  if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    if (prog.phase === "windup" && prog.wind < 0.45) return "scrap_guard";
    if (kind === "jabL" || kind === "body") return "scrap_jab_l";
    if (kind === "jabR") return "scrap_jab_r";
    return "scrap_uppercut";
  }
  return "scrap_guard";
}

export interface ScrapDrawPose {
  dx: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  baseW: number;
  baseH: number;
}

const GLOVE_UV: Record<ScrapSprite, { u: number; v: number }> = {
  scrap_guard: { u: 0.86, v: 0.34 },
  scrap_jab_l: { u: 0.97, v: 0.33 },
  scrap_jab_r: { u: 0.97, v: 0.28 },
  scrap_uppercut: { u: 0.84, v: 0.14 },
};

export function scrapDrawPose(
  x: number,
  feetY: number,
  height: number,
  pose: Pose,
  poseT: number,
  t: number,
  gassed = false,
  portrait = false,
): ScrapDrawPose | null {
  const img = getArt(scrapSrc(scrapSpriteForPose(pose, poseT)));
  if (!img) return null;
  const aspect = img.naturalWidth / img.naturalHeight;
  const baseH = height;
  const baseW = baseH * aspect;
  const idle = pose === "idle" || pose === "guard";
  const bounce = idle ? Math.sin(t * (gassed ? 11 : 7)) * (gassed ? 10 : 5) : 0;
  const kind = scrapPoseKind(pose);

  let dx = x;
  let dy = feetY + bounce;
  let rot = 0;
  let sx = 1;
  let sy = 1;

  if (pose === "dodgeL") {
    const snap = Math.min(1, poseT * 14);
    dx -= 28 + snap * 26;
    rot = -0.12;
  } else if (pose === "dodgeR") {
    const snap = Math.min(1, poseT * 14);
    dx += 24 + snap * 22;
    rot = 0.1;
  } else if (pose === "duck") {
    const drop = Math.min(1, poseT * 12);
    dy += 28 + drop * 36;
    sy = 0.9;
    sx = 1.04;
  } else if (pose === "block") {
    const set = Math.min(1, poseT * 16);
    dx += 4;
    dy -= 10 + set * 8;
    sx = 0.96;
    sy = 1.04;
    rot = -0.04;
  } else if (pose === "blockLow") {
    const set = Math.min(1, poseT * 16);
    dy += 22 + set * 16;
    sx = 1.08;
    sy = 0.86;
    rot = 0.05;
  } else if (pose === "hit") {
    const snap = Math.min(1, poseT * 10);
    dx -= 28 + snap * 22;
    dy += 8 + snap * 10;
    rot = -0.16 - snap * 0.18;
    sx = 1.06;
    sy = 0.9;
  } else if (pose === "knockdown") {
    const kd = knockdownFall(poseT);
    dx += kd.reel * 10 + kd.fall * (portrait ? 52 : 70);
    dy += kd.reel * 10 - kd.fall * height * (portrait ? 0.28 : 0.22);
    rot = kd.reel * 0.22 * (1 - kd.fall) + kd.fall * (Math.PI / 2) * 0.96;
    sx = 1.02;
    sy = 0.96;
  } else if (pose === "dazed") {
    const rise = getUpRise(poseT);
    if (rise < 1) {
      dx += (1 - rise) * (portrait ? 52 : 70);
      dy -= (1 - rise) * height * (portrait ? 0.28 : 0.22);
      rot = (1 - rise) * (Math.PI / 2) * 0.96;
    } else {
      rot = Math.sin(t * 12) * 0.08;
      dy += 8;
    }
  } else if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    const body = kind === "body";
    const superHit = kind === "super";
    const side = kind === "jabL" || kind === "body" ? -1 : 1;
    const reachY = portrait ? 1.55 : 1;
    if (prog.phase === "windup") {
      const coil = prog.wind;
      dx -= 16 + coil * 28;
      dy += (body || superHit ? 16 : 6) + coil * (superHit ? 26 : body ? 28 : 12);
      rot = side * (0.14 + coil * 0.2);
      sx = 0.9 - coil * 0.04;
      sy = body || superHit ? 0.82 : 0.94;
    } else if (prog.phase === "extend") {
      const ext = prog.extend;
      const lunge = 28 + ext * (superHit ? 70 : body ? 42 : portrait ? 52 : 64);
      dx += lunge;
      dy -= ext * (superHit ? 36 : body ? 4 : 16) * reachY - (body ? 28 : 0);
      rot = side * (-0.08 - ext * 0.16);
      sx = 1.08 + ext * 0.14;
      sy = 1.04 + ext * (superHit ? 0.16 : 0.08);
    } else {
      const back = prog.follow;
      dx += (1 - back) * (superHit ? 70 : 52);
      dy -= (1 - back) * (superHit ? 24 : 10) * reachY - (body ? (1 - back) * 22 : 0);
      rot = side * -0.08 * (1 - back);
      sx = 1.08 - back * 0.08;
      sy = 1.05 - back * 0.05;
    }
  } else if (pose === "victory") {
    dy -= 8 + Math.abs(Math.sin(t * 6)) * 8;
  }

  if (gassed && pose !== "knockdown" && pose !== "victory") {
    dy += 10 + Math.sin(t * 11) * 5;
    sy *= 0.94 + Math.sin(t * 11) * 0.04;
    sx *= 1.03;
    rot += Math.sin(t * 8) * 0.03;
  }

  return { dx, dy, rot, sx, sy, baseW, baseH };
}

export function scrapGloveTip(
  x: number,
  feetY: number,
  height: number,
  pose: Pose,
  poseT: number,
  t: number,
  gassed = false,
  portrait = false,
): { x: number; y: number } | null {
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed, portrait);
  if (!drawn) return null;
  const uv = GLOVE_UV[scrapSpriteForPose(pose, poseT)];
  const lx = -drawn.baseW * 0.42 + uv.u * drawn.baseW;
  const ly = -drawn.baseH + uv.v * drawn.baseH;
  const px = lx * drawn.sx;
  const py = ly * drawn.sy;
  const c = Math.cos(drawn.rot);
  const s = Math.sin(drawn.rot);
  return {
    x: drawn.dx + px * c - py * s,
    y: drawn.dy + px * s + py * c,
  };
}

export function drawScrapSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  height: number,
  pose: Pose,
  poseT: number,
  t: number,
  gear: GearLook,
  gassed = false,
  portrait = false,
  viewW = 0,
): void {
  const laid = pose === "knockdown" || (pose === "dazed" && getUpRise(poseT) < 1);
  const spritePose = laid ? "guard" : pose;
  const img = getArt(scrapSrc(scrapSpriteForPose(spritePose, poseT)));
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed, portrait);
  if (!img || !drawn) return;

  let { dx, dy, rot, sx, sy, baseW, baseH } = drawn;
  if (laid && viewW > 0) {
    const half = Math.max(baseW, baseH) * 0.52;
    dx = Math.max(half + 8, Math.min(viewW - half - 8, dx));
  }
  const kind = scrapPoseKind(pose);
  let ghosts: { x: number; y: number; rot: number; a: number }[] = [];

  if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    if (prog.phase === "extend" || (prog.phase === "follow" && prog.follow < 0.45)) {
      const ext = prog.phase === "extend" ? prog.extend : 1;
      ghosts = [
        { x: dx - 22 - ext * 18, y: dy + 4, rot: rot + 0.05, a: 0.38 },
        { x: dx - 42 - ext * 22, y: dy + 10, rot: rot + 0.1, a: 0.22 },
        { x: dx - 62 - ext * 24, y: dy + 16, rot: rot + 0.14, a: 0.12 },
      ];
    }
  }

  if (!laid) drawGearAura(ctx, dx, dy - baseH * 0.45, baseW * 0.42, gear, t, pose === "super");

  if (pose === "dodgeL" || pose === "dodgeR") drawSpeedLines(ctx, dx, dy - baseH * 0.5, pose === "dodgeL" ? -1 : 1);
  if (pose === "super" && poseT > 0.1) drawSuperBurst(ctx, dx + baseW * 0.28, dy - baseH * 0.78, t);

  for (const g of ghosts) {
    ctx.save();
    ctx.globalAlpha = g.a;
    ctx.translate(g.x, g.y);
    ctx.rotate(g.rot);
    ctx.filter = "brightness(1.35) saturate(1.6) hue-rotate(-8deg)";
    ctx.drawImage(img, -baseW * 0.42, -baseH, baseW, baseH);
    ctx.restore();
  }

  ctx.save();
  if (laid) {
    const cx = dx;
    const cy = dy - baseH * 0.38;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -baseW * 0.42, -baseH * 0.62, baseW, baseH);
  } else {
    ctx.translate(dx, dy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    if (pose === "hit") ctx.filter = "brightness(1.8) saturate(0.4)";
    else if (gassed) ctx.filter = "saturate(0.62) brightness(0.9) hue-rotate(12deg)";
    ctx.drawImage(img, -baseW * 0.42, -baseH, baseW, baseH);
    ctx.filter = "none";
  }
  ctx.restore();

  if (pose === "knockdown") {
    drawMatDust(ctx, dx, feetY, t, poseT);
    if (poseT > 0.45) drawDizzyStars(ctx, dx + baseH * 0.28, dy - baseH * 0.42, t);
  } else if (pose === "dazed") {
    drawDizzyStars(ctx, dx, dy - baseH - 6, t);
  }

  if (pose === "block" || pose === "blockLow") {
    drawShieldGlint(ctx, dx + baseW * 0.12, dy - baseH * (pose === "blockLow" ? 0.42 : 0.68), t, pose === "blockLow");
  }
  if (!laid) drawGearEmblem(ctx, dx - baseW * 0.18, dy - baseH * 0.22, gear);
}

function drawMatDust(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, poseT: number): void {
  const life = Math.max(0, 1 - Math.max(0, poseT - 0.35) * 0.7);
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.62 * life;
  ctx.fillStyle = "#d8c8a0";
  for (let i = 0; i < 7; i++) {
    const px = x - 42 + i * 14 + Math.sin(t * 8 + i) * 5;
    const py = y - 8 - (1 - life) * 18 - (i % 3) * 5;
    ctx.beginPath();
    ctx.ellipse(px, py, 12 + i, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDizzyStars(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t * 5.2 + (i * Math.PI * 2) / 3;
    starBurst(ctx, x + Math.cos(a) * 28, y + Math.sin(a) * 12, 10, i === 1 ? "#fff4c8" : "#ffe14a", 5);
  }
}

function drawGearAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  gear: GearLook,
  t: number,
  superPose: boolean,
): void {
  const pulse = 0.22 + Math.sin(t * 4) * 0.06;
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.15);
  g.addColorStop(0, hexAlpha(superPose ? "#ffb347" : gear.gloves, pulse + (superPose ? 0.2 : 0)));
  g.addColorStop(0.55, hexAlpha(gear.tank, 0.12));
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.15, r * 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGearEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, gear: GearLook): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  ctx.shadowColor = gear.bandana;
  ctx.shadowBlur = 10;
  ctx.fillStyle = gear.gloves;
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(13, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = gear.bandana;
  ctx.fillRect(-6, -4, 12, 8);
  ctx.strokeRect(-6, -4, 12, 8);
  ctx.restore();
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
): void {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const yy = y - 28 + i * 14;
    ctx.beginPath();
    ctx.moveTo(x - dir * 20, yy);
    ctx.lineTo(x - dir * 70, yy + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShieldGlint(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, low: boolean): void {
  ctx.save();
  ctx.strokeStyle = `rgba(180, 230, 255, ${0.55 + Math.sin(t * 10) * 0.25})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, low ? 34 : 28, low ? 0.2 : -0.8, low ? 2.4 : 0.9);
  ctx.stroke();
  ctx.restore();
}

function drawSuperBurst(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  const r = 34 + Math.sin(t * 22) * 6;
  const g = ctx.createRadialGradient(x, y, 6, x, y, r * 1.6);
  g.addColorStop(0, "rgba(255, 244, 180, 0.95)");
  g.addColorStop(0.4, "rgba(255, 138, 31, 0.7)");
  g.addColorStop(1, "rgba(255, 80, 20, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hexAlpha(hex: string, alpha: number): string {
  const raw = hex.replace("#", "");
  const n = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const r = Number.parseInt(n.slice(0, 2), 16);
  const g = Number.parseInt(n.slice(2, 4), 16);
  const b = Number.parseInt(n.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
