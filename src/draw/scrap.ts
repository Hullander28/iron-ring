import { getArt, scrapSrc, type ScrapSprite } from "../art";
import { scrapPoseKind, scrapSwingProgress } from "../game/anim";
import type { GearLook, Pose } from "../types";

export function scrapSpriteForPose(pose: Pose, poseT = 1): ScrapSprite {
  const kind = scrapPoseKind(pose);
  if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    if (prog.phase === "windup") return "scrap_guard";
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
    dx -= 18;
    dy += 10;
    rot = -0.1;
  } else if (pose === "knockdown" || pose === "dazed") {
    rot = pose === "knockdown" ? -0.55 : Math.sin(t * 12) * 0.08;
    dy += pose === "knockdown" ? 24 : 8;
  } else if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    const body = kind === "body";
    const superHit = kind === "super";
    const side = kind === "jabL" || kind === "body" ? -1 : 1;
    if (prog.phase === "windup") {
      const coil = prog.wind;
      dx -= 10 + coil * 16;
      dy += (body || superHit ? 10 : 4) + coil * (superHit ? 18 : body ? 14 : 6);
      rot = side * (0.08 + coil * 0.1);
      sx = 0.96;
      sy = body || superHit ? 0.9 : 0.97;
    } else if (prog.phase === "extend") {
      const ext = prog.extend;
      const lunge = 18 + ext * (superHit ? 46 : body ? 28 : 38);
      dx += lunge;
      dy -= ext * (superHit ? 22 : body ? 2 : 10) - (body ? 16 : 0);
      rot = side * (-0.04 - ext * 0.08);
      sx = 1.04 + ext * 0.08;
      sy = 1.02 + ext * (superHit ? 0.1 : 0.04);
    } else {
      const back = prog.follow;
      dx += (1 - back) * (superHit ? 42 : 32);
      dy -= (1 - back) * (superHit ? 16 : 6) - (body ? (1 - back) * 12 : 0);
      rot = side * -0.04 * (1 - back);
      sx = 1.04 - back * 0.04;
      sy = 1.03 - back * 0.03;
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
): { x: number; y: number } | null {
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed);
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
): void {
  const img = getArt(scrapSrc(scrapSpriteForPose(pose, poseT)));
  const drawn = scrapDrawPose(x, feetY, height, pose, poseT, t, gassed);
  if (!img || !drawn) return;

  const { dx, dy, rot, sx, sy, baseW, baseH } = drawn;
  const kind = scrapPoseKind(pose);
  let ghosts: { x: number; y: number; rot: number; a: number }[] = [];

  if (kind) {
    const prog = scrapSwingProgress(kind, poseT);
    if (prog.phase === "extend") {
      const ext = prog.extend;
      ghosts = [
        { x: dx - 18 - ext * 12, y: dy + 4, rot: rot + 0.04, a: 0.32 },
        { x: dx - 34 - ext * 16, y: dy + 8, rot: rot + 0.08, a: 0.18 },
        { x: dx - 50 - ext * 18, y: dy + 12, rot: rot + 0.12, a: 0.1 },
      ];
    }
  }

  drawGearAura(ctx, dx, dy - baseH * 0.45, baseW * 0.42, gear, t, pose === "super");

  if (pose === "dodgeL" || pose === "dodgeR") drawSpeedLines(ctx, dx, dy - baseH * 0.5, pose === "dodgeL" ? -1 : 1);
  if (pose === "super" && poseT > 0.07) drawSuperBurst(ctx, dx + baseW * 0.28, dy - baseH * 0.78, t);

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

  if (pose === "block" || pose === "blockLow") {
    drawShieldGlint(ctx, dx + baseW * 0.12, dy - baseH * (pose === "blockLow" ? 0.42 : 0.68), t, pose === "blockLow");
  }
  drawGearEmblem(ctx, dx - baseW * 0.18, dy - baseH * 0.22, gear);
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
