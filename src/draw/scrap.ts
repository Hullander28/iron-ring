import { getArt, scrapSrc, type ScrapSprite } from "../art";
import type { GearLook, Pose } from "../types";

export function scrapSpriteForPose(pose: Pose): ScrapSprite {
  if (pose === "punchL" || pose === "body") return "scrap_jab_l";
  if (pose === "punchR") return "scrap_jab_r";
  if (pose === "super") return "scrap_uppercut";
  return "scrap_guard";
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
): void {
  const img = getArt(scrapSrc(scrapSpriteForPose(pose)));
  if (!img) return;

  const aspect = img.naturalWidth / img.naturalHeight;
  const baseH = height;
  const baseW = baseH * aspect;
  const idle = pose === "idle" || pose === "guard";
  const bounce = idle ? Math.sin(t * 7) * 5 : 0;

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
  } else if (pose === "block" || pose === "blockLow") {
    sx = 0.94;
    sy = 0.96;
    dy += pose === "blockLow" ? 18 : 6;
  } else if (pose === "hit") {
    dx -= 18;
    dy += 10;
    rot = -0.1;
  } else if (pose === "knockdown" || pose === "dazed") {
    rot = pose === "knockdown" ? -0.55 : Math.sin(t * 12) * 0.08;
    dy += pose === "knockdown" ? 24 : 8;
  } else if (pose === "punchL" || pose === "punchR" || pose === "body") {
    const jab = Math.min(1, poseT * 16);
    dx += 10 + jab * 16;
    dy -= jab * 6;
    sx = 1.04;
    sy = 1.03;
  } else if (pose === "super") {
    const blast = Math.min(1, poseT * 12);
    dx += 8;
    dy -= 8 + blast * 10;
    sx = 1.08;
    sy = 1.08;
  } else if (pose === "victory") {
    dy -= 8 + Math.abs(Math.sin(t * 6)) * 8;
  }

  drawGearAura(ctx, dx, dy - baseH * 0.45, baseW * 0.42, gear, t, pose === "super");

  if (pose === "dodgeL" || pose === "dodgeR") drawSpeedLines(ctx, dx, dy - baseH * 0.5, pose === "dodgeL" ? -1 : 1);
  if (pose === "super") drawSuperBurst(ctx, dx + baseW * 0.28, dy - baseH * 0.78, t);

  ctx.save();
  ctx.translate(dx, dy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  if (pose === "hit") ctx.filter = "brightness(1.8) saturate(0.4)";
  ctx.drawImage(img, -baseW * 0.42, -baseH, baseW, baseH);
  ctx.filter = "none";
  ctx.restore();

  if (pose === "block" || pose === "blockLow") drawShieldGlint(ctx, dx + baseW * 0.12, dy - baseH * 0.62, t);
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

function drawShieldGlint(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.strokeStyle = `rgba(180, 230, 255, ${0.55 + Math.sin(t * 10) * 0.25})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 28, -0.8, 0.9);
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
