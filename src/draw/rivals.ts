import { fighterSrc, getArt, rivalFrameSrc, rivalGuardSrc, scrapSrc } from "../art";
import { rivalClipFor } from "../data/rivalClips";
import { RIVAL_TELLS } from "../data/rivalTells";
import { getUpRise, knockdownFall } from "../game/anim";
import { rivalFrameFor, type RivalFrame } from "../game/rivalAnim";
import type { AttackDef, Pose, Rival } from "../types";
import { starBurst } from "./primitives";

type Glove = { u: number; v: number };
type SpriteMetrics = {
  footU: number;
  footV: number;
  left: Glove;
  right: Glove;
  lead: Glove;
  strike: Glove;
};

const metricsCache = new Map<string, SpriteMetrics>();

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
  _outcome: unknown = null,
  gassed = false,
  portrait = false,
  viewW = 0,
  scrapX = 0,
  scrapH = 0,
  scrapDown = false,
  tellDur = 1,
  scrapFeet = 0,
): void {
  const guard = getArt(rivalGuardSrc(rival.id)) ?? getArt(fighterSrc(rival.id));
  if (!guard) return;

  const frame = rivalFrameFor(pose, poseT, tellDur, attack, scrapDown);
  const clip = rivalClipFor(rival.id, attack?.id);
  const punch =
    frame !== "guard" && clip ? getArt(rivalFrameSrc(rival.id, clip, frame)) : null;
  const img = punch ?? guard;
  const scale = height / Math.max(1, guard.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const metrics = spriteMetrics(img);

  let dx = x + sideShift;
  let dy = feetY;
  let rot = 0;
  let flash = 0;

  if (!scrapDown && pose === "hit") {
    const snap = Math.min(1, poseT * 9);
    dx += 18 + snap * 16;
    flash = 1;
  } else if (!scrapDown && pose === "stun") {
    dx += Math.sin(t * 16) * 5;
  } else if (!scrapDown && pose === "dazed") {
    const rise = getUpRise(poseT);
    if (rise < 1) {
      dx += (1 - rise) * (portrait ? 22 : -28);
      rot = -(1 - rise) * (Math.PI / 2);
    } else {
      dx += Math.sin(t * 16) * 5;
    }
  } else if (pose === "knockdown") {
    const kd = knockdownFall(poseT);
    dx -= kd.reel * 8;
    dx += kd.fall * (portrait ? 22 : -28);
    rot = -kd.reel * 0.24 * (1 - kd.fall) - kd.fall * (Math.PI / 2);
  } else if (pose === "victory") {
    dy -= 8 + Math.abs(Math.sin(t * 6)) * 6;
  }

  const closesDistance = attack?.kind !== "hazard" && attack?.kind !== "shout";
  const gloveY = dy - metrics.footV * drawH + metrics.strike.v * drawH;
  if (!scrapDown && closesDistance && pose === "attack" && frame === 3 && scrapX > 0 && scrapH > 0) {
    dx += reachShift(dx, drawW, metrics.footU, metrics.strike.u, scrapX, scrapH, scrapFeet, gloveY, viewW);
  } else if (!scrapDown && closesDistance && pose === "attack" && frame === 2 && scrapX > 0 && scrapH > 0) {
    dx += reachShift(dx, drawW, metrics.footU, metrics.strike.u, scrapX, scrapH, scrapFeet, gloveY, viewW) * 0.4;
  }

  if (gassed && pose !== "knockdown" && pose !== "victory" && !scrapDown) {
    rot += 0.04;
  }

  const laidAmt =
    pose === "knockdown" ? knockdownFall(poseT).fall : pose === "dazed" && !scrapDown ? 1 - getUpRise(poseT) : 0;
  const laid = laidAmt > 0.02;
  if (laid && viewW > 0) {
    const half = Math.max(drawW, drawH) * 0.52;
    dx = Math.max(half + 8, Math.min(viewW - half - 8, dx));
  }

  const footX = dx + (metrics.footU - 0.5) * drawW;
  const shadowRx = laid ? drawW * 0.38 + laidAmt * (drawH * 0.5 - drawW * 0.38) : drawW * 0.36;
  const shadowRy = laid ? 12 + laidAmt * 7 : 13;
  drawGroundShadow(ctx, laid ? dx : footX, feetY + 3, shadowRx, shadowRy);

  if (pose === "knockdown") drawDust(ctx, dx, feetY, t, poseT);

  const halfExtentY = laid
    ? Math.abs(drawW * 0.5 * Math.sin(rot)) + Math.abs(drawH * 0.5 * Math.cos(rot))
    : drawH * 0.5;
  const standCy = dy - drawH * 0.5;
  const floorCy = feetY - halfExtentY + drawW * 0.16;
  const laidCy = standCy + (floorCy - standCy) * laidAmt;

  ctx.save();
  if (laid) {
    ctx.translate(dx, laidCy);
    ctx.rotate(rot);
    ctx.drawImage(img, -drawW / 2, -drawH * 0.5, drawW, drawH);
  } else {
    const left = dx - metrics.footU * drawW;
    const top = dy - metrics.footV * drawH;
    ctx.translate(dx, dy);
    ctx.rotate(rot);
    if (flash > 0) ctx.filter = "brightness(2.4) saturate(0.15)";
    else if (gassed) ctx.filter = "saturate(0.58) brightness(0.88) hue-rotate(14deg)";
    ctx.drawImage(img, left - dx, top - dy, drawW, drawH);
    ctx.filter = "none";
  }
  ctx.restore();

  if (!scrapDown && pose === "tell" && attack) {
    const glove = tellGlove(metrics, attack, frame, rival.id, clip);
    const left = dx - metrics.footU * drawW;
    const top = dy - metrics.footV * drawH;
    const gleamX = left + glove.u * drawW;
    const gleamY = top + glove.v * drawH;
    if (!attack.feint) {
      const gleamR = Math.max(14, height * 0.07) + tellFlash * height * 0.035;
      drawGleam(ctx, gleamX, gleamY, gleamR, "#ffe14a", t);
      starBurst(ctx, gleamX, gleamY, gleamR * 0.72, "#fff4b0", 8);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.45;
      starBurst(ctx, gleamX, gleamY, Math.max(9, height * 0.04), "#c8c8c8", 8);
      ctx.restore();
    }
  }

  if (!scrapDown && pose === "hit") {
    starBurst(ctx, dx - 10, dy - drawH * 0.58, Math.max(14, height * 0.07), "#ffe14a", 10);
    starBurst(ctx, dx + 18, dy - drawH * 0.48, Math.max(10, height * 0.045), "#fff4c8", 8);
    drawSweat(ctx, dx, dy - drawH * 0.78, t);
  }

  if (!scrapDown && (pose === "stun" || (pose === "dazed" && getUpRise(poseT) >= 1))) {
    drawDazedStars(ctx, dx, dy - drawH - 8, t);
  }
  if (pose === "knockdown" && poseT > 0.42) {
    drawDazedStars(ctx, dx - drawH * 0.28, laidCy - halfExtentY - 6, t);
  }
  if (!scrapDown && pose === "dazed" && getUpRise(poseT) < 1) {
    drawDazedStars(ctx, dx - drawH * 0.22, laidCy - halfExtentY - 4, t);
  }
}

type ScrapEdge = { key: string; anchor: number; right: Int16Array; w: number; h: number };
let scrapEdge: ScrapEdge | null = null;

function scrapGuardEdge(): ScrapEdge | null {
  const img = getArt(scrapSrc("scrap_guard"));
  if (!img || img.naturalWidth < 2 || typeof document === "undefined") return null;
  if (scrapEdge?.key === img.src) return scrapEdge;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  c.drawImage(img, 0, 0);
  const data = c.getImageData(0, 0, w, h).data;
  const footTop = Math.floor(h * 0.86);
  let footSum = 0;
  let footCount = 0;
  const right = new Int16Array(h);
  right.fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 40) continue;
      right[y] = x;
      if (y >= footTop) {
        footSum += x;
        footCount += 1;
      }
    }
  }
  const anchor = footCount > 0 ? Math.min(0.72, Math.max(0.18, footSum / footCount / w)) : 0.42;
  scrapEdge = { key: img.src, anchor, right, w, h };
  return scrapEdge;
}

function scrapRightAt(scrapX: number, scrapFeet: number, scrapH: number, gloveY: number): number | null {
  const edge = scrapGuardEdge();
  if (!edge || scrapFeet <= 0) return null;
  const baseW = scrapH * (edge.w / edge.h);
  const top = scrapFeet - scrapH;
  let row = Math.round(((gloveY - top) / scrapH) * edge.h);
  row = Math.max(0, Math.min(edge.h - 1, row));
  let found = -1;
  for (let d = 0; d < edge.h; d++) {
    const up = row - d;
    const down = row + d;
    if (up >= 0 && edge.right[up] >= 0) {
      found = up;
      break;
    }
    if (down < edge.h && edge.right[down] >= 0) {
      found = down;
      break;
    }
  }
  if (found < 0) return null;
  return scrapX - edge.anchor * baseW + ((edge.right[found] + 1) / edge.w) * baseW;
}

function reachShift(
  dx: number,
  drawW: number,
  footU: number,
  leadU: number,
  scrapX: number,
  scrapH: number,
  scrapFeet: number,
  gloveY: number,
  viewW: number,
): number {
  const left = dx - footU * drawW;
  const gloveX = left + leadU * drawW;
  const scrapRight = scrapRightAt(scrapX, scrapFeet, scrapH, gloveY);
  // Meet Scrap's guard silhouette at the glove's height, then overlap so the punch connects.
  const target = scrapRight == null ? scrapX + scrapH * 0.22 : scrapRight - 22;
  let shift = target - gloveX;
  if (shift > 0) shift = 0;
  const rivalLeft = left + shift;
  if (viewW > 0 && rivalLeft < 8) shift += 8 - rivalLeft;
  if (shift > 0) shift = 0;
  return shift;
}

function tellGlove(
  metrics: SpriteMetrics,
  attack: AttackDef,
  frame: RivalFrame,
  rivalId: string,
  clip: string | null,
): Glove {
  if (clip && (frame === 1 || frame === 2)) {
    const anchored = RIVAL_TELLS[`${rivalId}/${clip}/${frame}`];
    if (anchored) return anchored;
  }
  if (attack.side === "right" && frame !== 3) return metrics.right;
  if (attack.side === "left") return metrics.left;
  return metrics.lead;
}

function spriteMetrics(img: HTMLImageElement): SpriteMetrics {
  const key = img.src;
  const cached = metricsCache.get(key);
  if (cached) return cached;
  const fallback: SpriteMetrics = {
    footU: 0.5,
    footV: 1,
    left: { u: 0.12, v: 0.55 },
    right: { u: 0.78, v: 0.52 },
    lead: { u: 0.08, v: 0.55 },
    strike: { u: 0.04, v: 0.5 },
  };
  if (typeof document === "undefined") {
    metricsCache.set(key, fallback);
    return fallback;
  }
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (w < 2 || h < 2) {
    metricsCache.set(key, fallback);
    return fallback;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) {
    metricsCache.set(key, fallback);
    return fallback;
  }
  c.drawImage(img, 0, 0);
  const data = c.getImageData(0, 0, w, h).data;
  let minY = h;
  let maxY = 0;
  let minX = w;
  let maxX = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 24) continue;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  if (maxY < minY) {
    metricsCache.set(key, fallback);
    return fallback;
  }
  const footTop = Math.max(minY, maxY - Math.max(4, Math.round((maxY - minY) * 0.08)));
  let footSum = 0;
  let footCount = 0;
  for (let y = footTop; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * w + x) * 4 + 3] < 24) continue;
      footSum += x;
      footCount++;
    }
  }
  const bodyH = Math.max(1, maxY - minY);
  const gloveTop = minY + bodyH * 0.28;
  const gloveBot = minY + bodyH * 0.72;
  const mid = (minX + maxX) / 2;
  let left = { x: maxX, y: (gloveTop + gloveBot) / 2, score: -1 };
  let right = { x: minX, y: (gloveTop + gloveBot) / 2, score: -1 };
  let lead = { x: maxX, y: (gloveTop + gloveBot) / 2 };
  let strike = { x: maxX, y: (gloveTop + gloveBot) / 2 };
  const strikeBot = Math.min(maxY, minY + Math.round(bodyH * 0.94));
  for (let y = minY; y <= strikeBot; y++) {
    for (let x = minX; x <= maxX; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 80) continue;
      if (x < strike.x && solidNeighbor(data, w, h, x, y)) strike = { x, y };
      if (y < gloveTop || y > gloveBot) continue;
      if (data[i + 3] < 24) continue;
      if (x < lead.x) lead = { x, y };
      if (x <= mid && x < left.x) left = { x, y, score: 1 };
      if (x >= mid && x > right.x) right = { x, y, score: 1 };
    }
  }
  const metrics: SpriteMetrics = {
    footU: (footCount ? footSum / footCount : (minX + maxX) / 2) / w,
    footV: (maxY + 1) / h,
    left: { u: (left.score > 0 ? left.x : minX) / w, v: (left.score > 0 ? left.y : lead.y) / h },
    right: { u: (right.score > 0 ? right.x : maxX) / w, v: (right.score > 0 ? right.y : lead.y) / h },
    lead: { u: lead.x / w, v: lead.y / h },
    strike: { u: strike.x / w, v: strike.y / h },
  };
  metricsCache.set(key, metrics);
  return metrics;
}

function solidNeighbor(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
): boolean {
  let n = 0;
  for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
    for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
      if (data[(yy * w + xx) * 4 + 3] >= 80) n++;
    }
  }
  return n >= 4;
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
