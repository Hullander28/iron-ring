import { getArt, scrapSrc, type ScrapFightSprite, type ScrapKdSprite, type ScrapPunchSprite } from "../art";
import {
  GETUP_RISE,
  KD_FALL,
  clamp,
  easeInCubic,
  easeOutCubic,
  getUpRise,
  lerp,
  scrapKdStage,
  scrapPoseKind,
  scrapSwingProgress,
  type ScrapKdStage,
  type ScrapSwingKind,
} from "../game/anim";
import type { GearLook, Pose } from "../types";
import { starBurst } from "./primitives";

const PUNCH_PREFIX: Record<ScrapSwingKind, "jab_l" | "jab_r" | "body" | "super"> = {
  jabL: "jab_l",
  jabR: "jab_r",
  body: "body",
  super: "super",
};

function punchSprite(kind: ScrapSwingKind, frame: 1 | 2 | 3 | 4 | 5 | 6 | 7): ScrapPunchSprite {
  return `scrap_${PUNCH_PREFIX[kind]}_${frame}` as ScrapPunchSprite;
}

export function scrapPunchFrame(kind: ScrapSwingKind, poseT: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const prog = scrapSwingProgress(kind, poseT);
  if (prog.phase === "windup") return prog.wind < 0.5 ? 1 : 2;
  if (prog.phase === "extend") {
    if (prog.extend < 0.34) return 3;
    if (prog.extend < 0.72) return 4;
    return 5;
  }
  if (prog.follow < 0.28) return 5;
  if (prog.follow < 0.55) return 6;
  return 7;
}

export function scrapSpriteForPose(pose: Pose, poseT = 1): ScrapFightSprite {
  const kind = scrapPoseKind(pose);
  if (kind) return punchSprite(kind, scrapPunchFrame(kind, poseT));
  if (pose === "dodgeL") return "scrap_dodge_l";
  if (pose === "dodgeR") return "scrap_dodge_r";
  if (pose === "duck") return "scrap_duck";
  if (pose === "block") return "scrap_block";
  if (pose === "blockLow") return "scrap_block_low";
  if (pose === "hit") return "scrap_hit";
  if (pose === "dazed") return "scrap_dazed";
  return "scrap_guard";
}

function kdSpriteFor(
  stage: ScrapKdStage,
  poseT: number,
  count: number,
): ScrapKdSprite {
  if (stage === "fall") {
    const u = clamp(poseT / KD_FALL, 0, 1);
    if (u < 0.28) return "scrap_kd_fall_1";
    if (u < 0.52) return "scrap_kd_fall_2";
    if (u < 0.84) return "scrap_kd_fall_3";
    return "scrap_kd_flat";
  }
  if (stage === "flat") return "scrap_kd_flat";
  if (stage === "pushup") return count >= 6 ? "scrap_kd_knee" : "scrap_kd_pushup";
  if (poseT < 0.16) return "scrap_kd_knee";
  return "scrap_kd_rising";
}

const footAnchorCache = new Map<string, number>();
const gloveUvCache = new Map<string, { u: number; v: number }>();
const footVCache = new Map<string, number>();

function spriteMetrics(img: HTMLImageElement): { anchor: number; glove: { u: number; v: number } } {
  const key = img.src;
  const cachedAnchor = footAnchorCache.get(key);
  const cachedGlove = gloveUvCache.get(key);
  if (cachedAnchor !== undefined && cachedGlove) return { anchor: cachedAnchor, glove: cachedGlove };

  const canvas = document.createElement("canvas");
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let anchor = 0.42;
  let glove = { u: 0.92, v: 0.32 };
  if (ctx && w > 0 && h > 0) {
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;
    const footTop = Math.floor(h * 0.86);
    let footSum = 0;
    let footCount = 0;
    let bestX = 0;
    let bestY = Math.floor(h * 0.32);
    let bestScore = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = data[(y * w + x) * 4 + 3];
        if (a < 40) continue;
        if (y >= footTop) {
          footSum += x;
          footCount += 1;
        }
        if (y < h * 0.72) {
          const score = x + (1 - y / h) * 8;
          if (score > bestScore) {
            bestScore = score;
            bestX = x;
            bestY = y;
          }
        }
      }
    }
    if (footCount > 0) anchor = clamp(footSum / footCount / w, 0.18, 0.72);
    if (bestScore >= 0) glove = { u: bestX / w, v: bestY / h };
  }
  footAnchorCache.set(key, anchor);
  gloveUvCache.set(key, glove);
  return { anchor, glove };
}

function spriteFootV(img: HTMLImageElement): number {
  const key = img.src;
  const cached = footVCache.get(key);
  if (cached !== undefined) return cached;
  const canvas = document.createElement("canvas");
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let footV = 1;
  if (ctx && w > 0 && h > 0) {
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let y = h - 1; y >= 0; y--) {
      let hit = false;
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 40) {
          hit = true;
          break;
        }
      }
      if (hit) {
        footV = (y + 1) / h;
        break;
      }
    }
  }
  footVCache.set(key, footV);
  return footV;
}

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

export interface ScrapReachView {
  w: number;
  rivalX: number;
  rivalH: number;
  shift: number;
}

function gloveOffsetX(img: HTMLImageElement, height: number): number {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const baseW = height * aspect;
  const metrics = spriteMetrics(img);
  return -baseW * metrics.anchor + metrics.glove.u * baseW;
}

function punchImpactDx(
  kind: ScrapSwingKind,
  x: number,
  height: number,
  reach: ScrapReachView | undefined,
): number {
  const fallback = x + (kind === "super" ? 118 : kind === "body" ? 96 : 124);
  if (!reach) return fallback;
  const img = getArt(scrapSrc(punchSprite(kind, 5)));
  if (!img) return fallback;
  const rivalX = reach.rivalX + reach.shift;
  const inset = kind === "body" ? 0.02 : kind === "super" ? 0.0 : 0.04;
  const targetX = rivalX - reach.rivalH * inset;
  const desired = targetX - gloveOffsetX(img, height);
  const minDx = Math.max(8, x - 36);
  const maxDx = Math.min(reach.w - 24, rivalX + reach.rivalH * 0.06);
  return clamp(desired, minDx, Math.max(minDx, maxDx));
}

export function scrapDrawPose(
  x: number,
  feetY: number,
  height: number,
  pose: Pose,
  poseT: number,
  t: number,
  gassed = false,
  portrait = false,
  reach?: ScrapReachView,
): ScrapDrawPose | null {
  const img = getArt(scrapSrc(scrapSpriteForPose(pose, poseT)));
  if (!img) return null;
  const aspect = img.naturalWidth / img.naturalHeight;
  const baseH = height;
  const baseW = baseH * aspect;
  const kind = scrapPoseKind(pose);

  let dx = x;
  let dy = feetY;
  let rot = 0;
  let sx = 1;
  let sy = 1;

  if (pose === "dodgeL") {
    const snap = Math.min(1, poseT * 14);
    dx -= 22 + snap * 20;
    rot = -0.06;
  } else if (pose === "dodgeR") {
    const snap = Math.min(1, poseT * 14);
    dx += 18 + snap * 16;
    rot = 0.05;
  } else if (pose === "duck") {
    sx = 1.02;
  } else if (pose === "block") {
    dx += 4;
    rot = -0.03;
  } else if (pose === "blockLow") {
    rot = 0.03;
  } else if (pose === "hit") {
    const snap = Math.min(1, poseT * 10);
    dx -= 18 + snap * 16;
    rot = -0.08 - snap * 0.08;
  } else if (pose === "knockdown") {
    dx -= 8;
  } else if (pose === "dazed") {
    rot = Math.sin(t * 12) * 0.05;
  } else if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    const coil = (portrait ? 1.12 : 1) * (kind === "super" ? 30 : 24);
    const wound = x - coil;
    const impactDx = punchImpactDx(kind, x, height, reach);
    if (prog.phase === "windup") {
      dx = lerp(x, wound, easeOutCubic(prog.wind));
    } else if (prog.phase === "extend") {
      dx = lerp(wound, impactDx, easeOutCubic(prog.extend));
    } else {
      dx = lerp(impactDx, x, easeInCubic(prog.follow));
    }
  } else if (pose === "victory") {
    dy -= Math.abs(Math.sin(t * 6)) * 6;
  }

  if (gassed && pose !== "knockdown" && pose !== "victory") {
    sy *= 0.97;
    sx *= 1.02;
    rot += Math.sin(t * 8) * 0.02;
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
  reach?: ScrapReachView,
): { x: number; y: number } | null {
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed, portrait, reach);
  if (!drawn) return null;
  const img = getArt(scrapSrc(scrapSpriteForPose(pose, poseT)));
  if (!img) return null;
  const metrics = spriteMetrics(img);
  const uv = metrics.glove;
  const lx = -drawn.baseW * metrics.anchor + uv.u * drawn.baseW;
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
  reach?: ScrapReachView,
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
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed, portrait, reach);
  if (!img || !drawn) return;

  const { dx, dy, rot, sx, sy, baseW, baseH } = drawn;
  const anchor = spriteMetrics(img).anchor;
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
    ctx.drawImage(img, -baseW * anchor, -baseH, baseW, baseH);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(dx, dy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  if (pose === "hit") ctx.filter = "brightness(1.8) saturate(0.4)";
  else if (gassed) ctx.filter = "saturate(0.62) brightness(0.9) hue-rotate(12deg)";
  ctx.drawImage(img, -baseW * anchor, -baseH, baseW, baseH);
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
  const matY = view.compact ? view.h * 0.9 : view.portrait ? view.h * 0.94 : view.h * 0.93;
  return { top, matY, maxW: Math.max(80, view.w - 16) };
}

function fitKdSprite(
  img: HTMLImageElement,
  stage: ScrapKdStage,
  view: ScrapKdView,
  standX: number,
  sprite: ScrapKdSprite,
): { dx: number; drawW: number; drawH: number; matY: number } {
  const box = kdSafeBox(view);
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const maxH = Math.max(48, box.matY - box.top);
  let drawH: number;
  const wideCap = view.w * (view.portrait ? 0.92 : view.compact ? 0.4 : 0.44);
  if (stage === "flat" || sprite === "scrap_kd_flat") {
    const drawW = Math.min(box.maxW * 0.98, wideCap);
    drawH = drawW / aspect;
    const cap = maxH * (view.portrait ? 0.22 : 0.42);
    if (drawH > cap) drawH = cap;
  } else if (stage === "fall" && aspect > 1.8) {
    const drawW = Math.min(box.maxW * 0.9, view.w * (view.portrait ? 0.56 : view.compact ? 0.5 : 0.46));
    drawH = drawW / aspect;
    const cap = maxH * (view.portrait ? 0.28 : view.compact ? 0.56 : 0.52);
    if (drawH > cap) drawH = cap;
  } else if (stage === "fall") {
    drawH = Math.min(maxH * 0.9, view.h * (view.portrait ? 0.3 : view.compact ? 0.58 : 0.68));
    if (view.portrait && drawH * aspect > view.w * 0.52) drawH = (view.w * 0.52) / aspect;
  } else if (sprite === "scrap_kd_pushup" || sprite === "scrap_kd_knee") {
    drawH = Math.min(maxH * 0.72, view.h * (view.portrait ? 0.34 : view.compact ? 0.46 : 0.5));
    const pushCap = view.w * (view.portrait ? 0.56 : view.compact ? 0.46 : 0.42);
    if (drawH * aspect > pushCap) drawH = pushCap / aspect;
  } else {
    drawH = Math.min(maxH * 0.92, view.h * (view.portrait ? 0.4 : view.compact ? 0.52 : 0.70));
    const riseCap = view.w * (view.portrait ? 0.46 : 0.34);
    if (drawH * aspect > riseCap) drawH = riseCap / aspect;
  }
  if (drawH * aspect > box.maxW) drawH = box.maxW / aspect;
  if (drawH > maxH) drawH = maxH;
  const drawW = drawH * aspect;
  const downPose =
    stage === "flat" ||
    stage === "pushup" ||
    sprite === "scrap_kd_flat" ||
    sprite === "scrap_kd_fall_3" ||
    sprite === "scrap_kd_pushup" ||
    sprite === "scrap_kd_knee" ||
    (view.portrait && (stage === "rising" || stage === "fall"));
  const preferX = downPose
    ? view.w *
      (view.portrait
        ? sprite === "scrap_kd_flat" || stage === "flat"
          ? 0.5
          : stage === "fall"
            ? 0.28
            : 0.32
        : view.compact
          ? 0.4
          : 0.28)
    : standX;
  const leftPad = view.compact ? 120 : 8;
  const dx = clamp(preferX, drawW * 0.5 + leftPad, view.w - drawW * 0.5 - 8);
  return { dx, drawW, drawH, matY: box.matY };
}

function kdPoseForStage(
  stage: ScrapKdStage,
  poseT: number,
  t: number,
  view: ScrapKdView,
  standX: number,
): KdFit | null {
  const sprite = kdSpriteFor(stage, poseT, view.count);
  const img = getArt(scrapSrc(sprite));
  if (!img) return null;
  const fit = fitKdSprite(img, stage, view, standX, sprite);
  let dx = fit.dx;
  let dy = fit.matY + fit.drawH * (1 - spriteFootV(img));
  let rot = 0;
  let sx = 1;
  let sy = 1;

  if (stage === "fall") {
    const u = clamp(poseT / KD_FALL, 0, 1);
    dx -= u * (view.portrait ? 10 : 18);
    dx = clamp(dx, fit.drawW * 0.5 + (view.compact ? 120 : 8), view.w - fit.drawW * 0.5 - 8);
    const falling = kdSpriteFor(stage, poseT, view.count);
    if (falling !== "scrap_kd_fall_1" && falling !== "scrap_kd_flat") {
      const drop = easeOutCubic(clamp(u / 0.78, 0, 1));
      const lift = (1 - drop) * (view.compact ? 28 : view.portrait ? 36 : 48);
      dy -= lift;
    }
  } else if (stage === "pushup") {
    dx += Math.sin(t * 17) * 1.2;
  } else if (stage === "rising") {
    const rise = getUpRise(poseT);
    dx = lerp(view.w * (view.portrait ? 0.34 : view.compact ? 0.4 : 0.32), standX, rise);
    dx = clamp(dx, fit.drawW * 0.5 + (view.compact ? 120 : 8), view.w - fit.drawW * 0.5 - 8);
  }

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
  const sprite = kdSpriteFor(stage, poseT, view.count);
  const img = getArt(scrapSrc(sprite));
  const fit = kdPoseForStage(stage, poseT, t, view, standX);
  if (!img || !fit) return;

  const laid = stage === "flat" || stage === "pushup" || sprite === "scrap_kd_flat";
  const planted = laid || stage !== "fall" || poseT > KD_FALL * 0.72;
  const shadowRx = laid ? fit.drawW * (stage === "flat" ? 0.46 : 0.36) : fit.drawW * 0.28;
  const shadowRy = laid ? 4 : 3;
  if (planted && sprite !== "scrap_kd_flat" && sprite !== "scrap_kd_pushup") {
    ctx.save();
    ctx.fillStyle = "rgba(8, 6, 12, 0.34)";
    ctx.beginPath();
    ctx.ellipse(fit.dx, fit.matY + 1, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const fade = 0.14;
  let prevStage: ScrapKdStage | null = null;
  let prevAlpha = 0;
  if (stage === "pushup" && view.count === 5 && view.countT < fade) {
    prevStage = "flat";
    prevAlpha = 1 - clamp(view.countT / fade, 0, 1);
  } else if (stage === "flat" && view.scrapKd >= 3 && view.count === 8 && view.countT < fade) {
    prevStage = "pushup";
    prevAlpha = 1 - clamp(view.countT / fade, 0, 1);
  } else if (stage === "rising" && poseT < 0.08) {
    prevStage = "pushup";
    prevAlpha = 1 - clamp(poseT / 0.08, 0, 1);
  }

  if (prevStage && prevAlpha > 0.02) {
    const prevT = poseT;
    const prevSprite = kdSpriteFor(prevStage, prevT, view.count);
    const prevImg = getArt(scrapSrc(prevSprite));
    const prevFit = kdPoseForStage(prevStage, prevT, t, view, standX);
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
      const anchor = spriteMetrics(guard).anchor;
      ctx.save();
      ctx.globalAlpha = settle;
      ctx.translate(standX, fit.matY);
      ctx.drawImage(guard, -baseW * anchor, -baseH, baseW, baseH);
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
