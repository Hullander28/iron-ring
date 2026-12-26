import { getArt, scrapSrc, type ScrapFightSprite, type ScrapKdSprite } from "../art";
import {
  GETUP_RISE,
  KD_FALL,
  clamp,
  getUpRise,
  lerp,
  scrapKdStage,
  scrapPoseKind,
  scrapSwingProgress,
  type ScrapKdStage,
} from "../game/anim";
import type { GearLook, Pose } from "../types";
import { starBurst } from "./primitives";

export function scrapSpriteForPose(pose: Pose, poseT = 1): ScrapFightSprite {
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

const KD_SPRITE: Record<ScrapKdStage, ScrapKdSprite> = {
  fall: "scrap_kd_fall",
  flat: "scrap_kd_flat",
  pushup: "scrap_kd_pushup",
  rising: "scrap_kd_rising",
};

export interface ScrapKdView {
  w: number;
  h: number;
  portrait: boolean;
  compact: boolean;
  phase: string;
  count: number;
  countT: number;
  scrapKd: number;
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

const GLOVE_UV: Record<ScrapFightSprite, { u: number; v: number }> = {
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
    dx -= 8;
    dy += 6;
  } else if (pose === "dazed") {
    rot = Math.sin(t * 12) * 0.08;
    dy += 8;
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
  kdView?: ScrapKdView,
): void {
  const view = kdView ?? {
    w: viewW,
    h: Math.max(feetY, height),
    portrait,
    compact: false,
    phase: pose === "knockdown" ? "count" : "fight",
    count: pose === "knockdown" ? 3 : 0,
    countT: 0.3,
    scrapKd: 1,
  };
  const stage = scrapKdStage(pose, poseT, view.count, view.scrapKd);
  if (stage) {
    drawScrapKnockdown(ctx, x, feetY, height, pose, poseT, t, stage, view);
    return;
  }

  const img = getArt(scrapSrc(scrapSpriteForPose(pose, poseT)));
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed, portrait);
  if (!img || !drawn) return;

  const { dx, dy, rot, sx, sy, baseW, baseH } = drawn;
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

  drawGearAura(ctx, dx, dy - baseH * 0.45, baseW * 0.42, gear, t, pose === "super");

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
  ctx.translate(dx, dy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  if (pose === "hit") ctx.filter = "brightness(1.8) saturate(0.4)";
  else if (gassed) ctx.filter = "saturate(0.62) brightness(0.9) hue-rotate(12deg)";
  ctx.drawImage(img, -baseW * 0.42, -baseH, baseW, baseH);
  ctx.filter = "none";
  ctx.restore();

  if (pose === "dazed") {
    drawDizzyStars(ctx, dx, dy - baseH - 6, t);
  }

  if (pose === "block" || pose === "blockLow") {
    drawShieldGlint(ctx, dx + baseW * 0.12, dy - baseH * (pose === "blockLow" ? 0.42 : 0.68), t, pose === "blockLow");
  }
  drawGearEmblem(ctx, dx - baseW * 0.18, dy - baseH * 0.22, gear);
}

interface KdFit {
  dx: number;
  dy: number;
  drawW: number;
  drawH: number;
  matY: number;
  rot: number;
  sx: number;
  sy: number;
}

function kdSafeBox(view: ScrapKdView): { top: number; matY: number; maxW: number } {
  const top = view.h * (view.portrait ? 0.155 : view.compact ? 0.16 : 0.11);
  const matY = view.compact ? view.h * 0.80 : view.portrait ? view.h * 0.868 : view.h * 0.93;
  return { top, matY, maxW: Math.max(80, view.w - 16) };
}

function fitKdSprite(
  img: HTMLImageElement,
  stage: ScrapKdStage,
  view: ScrapKdView,
  standX: number,
): { dx: number; drawW: number; drawH: number; matY: number } {
  const box = kdSafeBox(view);
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const maxH = Math.max(48, box.matY - box.top);
  let drawH: number;
  if (stage === "flat") {
    const drawW = Math.min(box.maxW * 0.98, view.w * (view.portrait ? 0.96 : view.compact ? 0.62 : 0.52));
    drawH = drawW / aspect;
    const cap = maxH * (view.portrait ? 0.38 : 0.46);
    if (drawH > cap) drawH = cap;
  } else if (stage === "pushup") {
    drawH = Math.min(maxH * 0.64, view.h * (view.portrait ? 0.32 : view.compact ? 0.44 : 0.44));
  } else {
    drawH = Math.min(maxH * 0.92, view.h * (view.portrait ? 0.50 : view.compact ? 0.50 : 0.70));
  }
  if (drawH * aspect > box.maxW) drawH = box.maxW / aspect;
  const drawW = drawH * aspect;
  const preferX =
    stage === "flat" || stage === "pushup" ? view.w * (view.portrait ? 0.5 : view.compact ? 0.4 : 0.36) : standX;
  const dx = clamp(preferX, drawW * 0.5 + 8, view.w - drawW * 0.5 - 8);
  return { dx, drawW, drawH, matY: box.matY };
}

function kdPoseForStage(
  stage: ScrapKdStage,
  poseT: number,
  t: number,
  view: ScrapKdView,
  standX: number,
): KdFit | null {
  const img = getArt(scrapSrc(KD_SPRITE[stage]));
  if (!img) return null;
  const fit = fitKdSprite(img, stage, view, standX);
  const top = kdSafeBox(view).top;
  let dx = fit.dx;
  let dy = fit.matY;
  let rot = 0;
  let sx = 1;
  let sy = 1;

  if (stage === "fall") {
    const u = clamp(poseT / KD_FALL, 0, 1);
    const air = Math.sin(u * Math.PI);
    dx -= air * (view.portrait ? 16 : 26) + u * (view.portrait ? 18 : 30);
    dy -= air * (view.portrait ? 62 : view.compact ? 22 : 64) + (1 - u) * 8;
    rot = -0.08 - u * 0.18;
    dx = clamp(dx, fit.drawW * 0.5 + 8, view.w - fit.drawW * 0.5 - 8);
  } else if (stage === "flat") {
    const landT = Math.max(0, poseT - KD_FALL);
    if (landT < 0.32) {
      const bounce = Math.sin((landT / 0.32) * Math.PI) * (view.portrait ? 12 : 8);
      dy -= bounce;
      sy = 1 - bounce * 0.006;
      sx = 1 + bounce * 0.004;
    } else {
      dy += Math.sin(t * 2.4) * 1.2;
    }
  } else if (stage === "pushup") {
    const strain = Math.sin(t * 9.5);
    const bob = Math.sin(t * 6.2) * (view.portrait ? 5 : 4);
    dy -= 2 + bob;
    dx += Math.sin(t * 17) * 1.6;
    rot = strain * 0.018;
    sy = 1 + strain * 0.025;
    sx = 1 - strain * 0.012;
  } else {
    const rise = getUpRise(poseT);
    dy += (1 - rise) * (view.portrait ? 18 : 12);
    dx = lerp(view.w * (view.portrait ? 0.5 : 0.38), standX, rise);
    dx = clamp(dx, fit.drawW * 0.5 + 8, view.w - fit.drawW * 0.5 - 8);
    sy = 0.94 + rise * 0.06;
  }

  if (dy - fit.drawH < top) dy = top + fit.drawH;

  return { dx, dy, drawW: fit.drawW, drawH: fit.drawH, matY: fit.matY, rot, sx, sy };
}

function drawKdImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  fit: KdFit,
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(fit.dx, fit.dy);
  ctx.rotate(fit.rot);
  ctx.scale(fit.sx, fit.sy);
  ctx.drawImage(img, -fit.drawW * 0.5, -fit.drawH, fit.drawW, fit.drawH);
  ctx.restore();
}

function drawScrapKnockdown(
  ctx: CanvasRenderingContext2D,
  standX: number,
  _feetY: number,
  standH: number,
  _pose: Pose,
  poseT: number,
  t: number,
  stage: ScrapKdStage,
  view: ScrapKdView,
): void {
  const img = getArt(scrapSrc(KD_SPRITE[stage]));
  const fit = kdPoseForStage(stage, poseT, t, view, standX);
  if (!img || !fit) return;

  const laid = stage === "flat" || stage === "pushup";
  const shadowRx = laid ? fit.drawW * (stage === "flat" ? 0.48 : 0.4) : fit.drawW * 0.28;
  const shadowRy = laid ? (view.portrait ? 16 : 12) : 10;
  ctx.save();
  ctx.fillStyle = "rgba(8, 6, 12, 0.42)";
  ctx.beginPath();
  ctx.ellipse(fit.dx, fit.matY + 3, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const fade = 0.18;
  let prevStage: ScrapKdStage | null = null;
  let prevAlpha = 0;
  if (stage === "flat" && poseT < KD_FALL + fade) {
    prevStage = "fall";
    prevAlpha = 1 - clamp((poseT - KD_FALL) / fade, 0, 1);
  } else if (stage === "pushup" && view.count === 5 && view.countT < fade) {
    prevStage = "flat";
    prevAlpha = 1 - clamp(view.countT / fade, 0, 1);
  } else if (stage === "flat" && view.scrapKd >= 3 && view.count === 8 && view.countT < fade) {
    prevStage = "pushup";
    prevAlpha = 1 - clamp(view.countT / fade, 0, 1);
  } else if (stage === "rising" && poseT < fade) {
    prevStage = "pushup";
    prevAlpha = 1 - clamp(poseT / fade, 0, 1);
  }

  if (prevStage && prevAlpha > 0.02) {
    const prevImg = getArt(scrapSrc(KD_SPRITE[prevStage]));
    const prevFit = kdPoseForStage(prevStage, prevStage === "fall" ? KD_FALL : poseT, t, view, standX);
    if (prevImg && prevFit) drawKdImage(ctx, prevImg, prevFit, prevAlpha);
  }

  const settle = stage === "rising" ? clamp((poseT - (GETUP_RISE - 0.16)) / 0.16, 0, 1) : 0;
  drawKdImage(ctx, img, fit, 1 - settle * 0.92);

  if (settle > 0.04) {
    const guard = getArt(scrapSrc("scrap_guard"));
    if (guard) {
      const aspect = guard.naturalWidth / guard.naturalHeight;
      const baseH = standH;
      const baseW = baseH * aspect;
      ctx.save();
      ctx.globalAlpha = settle;
      ctx.translate(standX, fit.matY);
      ctx.drawImage(guard, -baseW * 0.42, -baseH, baseW, baseH);
      ctx.restore();
    }
  }

  if (stage === "flat" && poseT >= KD_FALL && poseT < KD_FALL + 0.55) {
    drawMatDust(ctx, fit.dx, fit.matY, t, poseT - KD_FALL);
  } else if (stage === "fall" && poseT > KD_FALL * 0.82) {
    drawMatDust(ctx, fit.dx, fit.matY, t, 0.05);
  }

  if (stage === "pushup") {
    drawKdSweat(ctx, fit.dx + fit.drawW * 0.18, fit.dy - fit.drawH * 0.78, t);
  }
}

function drawMatDust(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, landT: number): void {
  const life = Math.max(0, 1 - landT * 1.35);
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.62 * life;
  ctx.fillStyle = "#d8c8a0";
  for (let i = 0; i < 8; i++) {
    const px = x - 56 + i * 16 + Math.sin(t * 8 + i) * 5;
    const py = y - 8 - (1 - life) * 18 - (i % 3) * 5;
    ctx.beginPath();
    ctx.ellipse(px, py, 12 + i, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKdSweat(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.fillStyle = "#9ad8ff";
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const px = x - 18 + i * 12;
    const py = y + ((t * 70 + i * 11) % 26);
    ctx.beginPath();
    ctx.ellipse(px, py, 3.1, 5.1, 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
