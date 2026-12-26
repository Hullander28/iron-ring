import { INK, starBurst } from "./primitives";
import {
  clamp,
  easeOutCubic,
  isHeavySwing,
  lerp,
  rivalSwingProgress,
  scrapSwingProgress,
  swingPathFor,
  type RivalOutcome,
  type ScrapSwingKind,
  type SwingPath,
} from "../game/anim";
import type { AttackDef, Pose, Rival } from "../types";

export interface FightLayout {
  w: number;
  h: number;
  portrait: boolean;
  compact: boolean;
  scrapX: number;
  scrapFeet: number;
  scrapH: number;
  rivalX: number;
  rivalFeet: number;
  rivalH: number;
  shift: number;
}

interface Pt {
  x: number;
  y: number;
}

export function scrapTargets(layout: FightLayout, pose: Pose): { head: Pt; body: Pt; guard: Pt } {
  const dodge = pose === "dodgeL" ? -1 : pose === "dodgeR" ? 1 : 0;
  const duck = pose === "duck" || pose === "blockLow" ? 1 : 0;
  const x = layout.scrapX + dodge * layout.scrapH * 0.12;
  const feet = layout.scrapFeet + duck * layout.scrapH * 0.08;
  return {
    head: { x: x + layout.scrapH * 0.1, y: feet - layout.scrapH * 0.72 },
    body: { x: x + layout.scrapH * 0.08, y: feet - layout.scrapH * 0.4 },
    guard: { x: x + layout.scrapH * 0.14, y: feet - layout.scrapH * (pose === "blockLow" ? 0.38 : 0.62) },
  };
}

export function rivalAnchors(layout: FightLayout): { left: Pt; right: Pt; chest: Pt; hip: Pt } {
  const x = layout.rivalX + layout.shift;
  return {
    left: { x: x - layout.rivalH * 0.18, y: layout.rivalFeet - layout.rivalH * 0.64 },
    right: { x: x + layout.rivalH * 0.16, y: layout.rivalFeet - layout.rivalH * 0.62 },
    chest: { x: x - layout.rivalH * 0.04, y: layout.rivalFeet - layout.rivalH * 0.54 },
    hip: { x: x - layout.rivalH * 0.06, y: layout.rivalFeet - layout.rivalH * 0.34 },
  };
}

export function drawScrapSwingFx(
  ctx: CanvasRenderingContext2D,
  layout: FightLayout,
  kind: ScrapSwingKind,
  poseT: number,
  connected: boolean,
  blocked: boolean,
): void {
  const prog = scrapSwingProgress(kind, poseT);
  if (prog.phase === "windup") return;

  const body = kind === "body";
  const superHit = kind === "super";
  const from: Pt = {
    x: layout.scrapX + layout.scrapH * (kind === "jabL" || body ? 0.16 : 0.22),
    y: layout.scrapFeet - layout.scrapH * (body ? 0.38 : superHit ? 0.78 : 0.58),
  };
  const reach = prog.phase === "extend" ? easeOutCubic(prog.extend) : 1 - prog.follow * 0.7;
  const impact: Pt = {
    x: layout.rivalX + layout.shift - layout.rivalH * 0.12,
    y: layout.rivalFeet - layout.rivalH * (body ? 0.42 : superHit ? 0.8 : 0.84),
  };
  const target: Pt = {
    x: lerp(from.x, impact.x, reach),
    y: lerp(from.y, impact.y, reach),
  };
  const ctrl: Pt = {
    x: (from.x + target.x) * 0.5,
    y: Math.min(from.y, target.y) - layout.h * (superHit ? 0.1 : body ? 0.01 : 0.06),
  };

  drawTaperedSmear(
    ctx,
    from,
    ctrl,
    target,
    layout.scrapH * (superHit ? 0.055 : 0.038),
    superHit ? "#ff8a1f" : "#1ec8c0",
    superHit ? "#ffe14a" : "#f4fffe",
    reach,
  );

  if (prog.phase === "follow" && prog.follow < 0.55 && (connected || blocked)) {
    const ix = layout.rivalX + layout.shift - layout.rivalH * 0.08;
    const iy = layout.rivalFeet - layout.rivalH * (body ? 0.42 : 0.84);
    if (blocked) drawClash(ctx, ix, iy, layout.rivalH * 0.12, "#9ad8ff");
    else drawImpactBurst(ctx, ix, iy, layout.rivalH * (superHit ? 0.16 : 0.11), superHit);
  }
}

export function drawRivalSwingFx(
  ctx: CanvasRenderingContext2D,
  layout: FightLayout,
  rival: Rival,
  attack: AttackDef,
  pose: Pose,
  poseT: number,
  scrapPose: Pose,
  outcome: RivalOutcome | null,
): void {
  if (pose !== "attack" || attack.feint) return;
  const path = swingPathFor(attack);
  const heavy = isHeavySwing(attack);
  const prog = rivalSwingProgress(poseT);
  const anchors = rivalAnchors(layout);
  const targets = scrapTargets(layout, scrapPose);
  const start = startFor(path, anchors);
  const aimed = aimFor(path, targets, scrapPose, outcome);
  const whip = Math.max(0.12, prog.swing);
  const glove = pointOnPath(path, start, aimed, whip, layout);
  const size =
    layout.rivalH *
    (path === "jab" ? 0.1 + whip * 0.12 : heavy ? 0.175 : 0.145) *
    (layout.portrait ? 0.95 : 1);

  drawSpeedBurst(ctx, start.x, start.y, glove.x, glove.y, rival.look.accent);

  const tail = pointOnPath(path, start, aimed, Math.max(0, whip - 0.88), layout);
  const ctrl = controlFor(path, start, aimed, layout);
  drawTaperedSmear(
    ctx,
    tail,
    ctrl,
    glove,
    size * (heavy ? 0.62 : 0.48),
    heavy ? rival.look.accent : rival.look.gloves,
    "#fff8dc",
    whip,
  );

  const elbow = pointOnPath(path, start, aimed, Math.max(0, whip - 0.55), layout);
  drawForearm(ctx, elbow, glove, rival.look.skin, rival.look.skinShade, size * 0.34);
  drawBoxingGlove(ctx, glove.x, glove.y, size, rival.look.gloves, rival.look.gloveShade, gloveAngle(path, whip, attack.side));

  if (poseT >= 0.2 && outcome && outcome !== "pending") {
    if (outcome === "block") drawClash(ctx, aimed.x, aimed.y, layout.scrapH * 0.11, "#9ad8ff");
    else if (outcome === "hit") drawImpactBurst(ctx, aimed.x, aimed.y, layout.scrapH * 0.12, heavy);
    else drawWhiff(ctx, glove.x, glove.y, aimed.x, aimed.y, rival.look.gloves);
  }
}

export function drawGuardSheen(
  ctx: CanvasRenderingContext2D,
  layout: FightLayout,
  pose: Pose,
  t: number,
): void {
  if (pose !== "block" && pose !== "blockLow") return;
  const g = scrapTargets(layout, pose).guard;
  ctx.save();
  ctx.strokeStyle = `rgba(180, 230, 255, ${0.55 + Math.sin(t * 12) * 0.25})`;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(g.x, g.y, layout.scrapH * 0.12, -1.1, 0.9);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(g.x, g.y, layout.scrapH * 0.09, -0.8, 0.5);
  ctx.stroke();
  ctx.restore();
}

function startFor(path: SwingPath, a: ReturnType<typeof rivalAnchors>): Pt {
  if (path === "hookL") return a.left;
  if (path === "hookR" || path === "haymaker") return a.right;
  if (path === "body" || path === "uppercut") return a.hip;
  if (path === "overhead") return { x: a.chest.x, y: a.chest.y - 48 };
  return a.chest;
}

function aimFor(
  path: SwingPath,
  targets: ReturnType<typeof scrapTargets>,
  scrapPose: Pose,
  outcome: RivalOutcome | null,
): Pt {
  const dodged = outcome === "dodge" || scrapPose === "dodgeL" || scrapPose === "dodgeR" || scrapPose === "duck";
  if (path === "body" || path === "uppercut") {
    return dodged ? { x: targets.body.x - 36, y: targets.body.y + 10 } : scrapPose === "blockLow" ? targets.guard : targets.body;
  }
  if (dodged) {
    const side = scrapPose === "dodgeL" ? 46 : scrapPose === "dodgeR" ? -50 : 0;
    return { x: targets.head.x + side, y: targets.head.y + (scrapPose === "duck" ? 28 : 0) };
  }
  if (scrapPose === "block" || outcome === "block") return targets.guard;
  return targets.head;
}

function controlFor(path: SwingPath, start: Pt, end: Pt, layout: FightLayout): Pt {
  const midX = (start.x + end.x) * 0.5;
  const midY = (start.y + end.y) * 0.5;
  if (path === "hookL") return { x: midX - layout.w * 0.02, y: midY - layout.h * 0.12 };
  if (path === "hookR") return { x: midX + layout.w * 0.05, y: midY - layout.h * 0.14 };
  if (path === "haymaker") return { x: midX + layout.w * 0.08, y: Math.min(start.y, end.y) - layout.h * 0.18 };
  if (path === "body") return { x: midX, y: Math.max(start.y, end.y) + layout.h * 0.1 };
  if (path === "uppercut") return { x: midX - layout.w * 0.03, y: Math.max(start.y, end.y) + layout.h * 0.08 };
  if (path === "overhead") return { x: midX, y: Math.min(start.y, end.y) - layout.h * 0.14 };
  return { x: midX, y: midY - layout.h * 0.03 };
}

function pointOnPath(path: SwingPath, start: Pt, end: Pt, t: number, layout: FightLayout): Pt {
  const p = quad(start, controlFor(path, start, end, layout), end, clamp(t, 0, 1));
  return { x: clamp(p.x, 12, layout.w - 12), y: clamp(p.y, 12, layout.h - 12) };
}

function gloveAngle(path: SwingPath, whip: number, side: AttackDef["side"]): number {
  if (path === "jab") return -0.2;
  if (path === "uppercut") return -1.15 + whip * 0.35;
  if (path === "body") return 0.55 - whip * 0.95;
  if (path === "overhead") return 1.15;
  if (path === "hookL" || side === "left") return -0.9 + whip * 1.5;
  return 0.75 - whip * 1.55;
}

function quad(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

function drawTaperedSmear(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  ctrl: Pt,
  to: Pt,
  width: number,
  core: string,
  glow: string,
  amount: number,
): void {
  if (amount <= 0.05) return;
  const ribbon = (extra: number, fill: string) => {
    const steps = 18;
    const left: Pt[] = [];
    const right: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * amount;
      const p = quad(from, ctrl, to, t);
      const p2 = quad(from, ctrl, to, Math.min(1, t + 0.02));
      const dx = p2.x - p.x;
      const dy = p2.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const taper = 0.34 + (i / steps) * 0.66;
      const w = width * taper + extra;
      const nx = (-dy / len) * w;
      const ny = (dx / len) * w;
      left.push({ x: p.x + nx, y: p.y + ny });
      right.push({ x: p.x - nx, y: p.y - ny });
    }
    ctx.beginPath();
    ctx.moveTo(left[0]!.x, left[0]!.y);
    for (const p of left) ctx.lineTo(p.x, p.y);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i]!.x, right[i]!.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.save();
  ctx.lineJoin = "round";
  ribbon(4.5, INK);
  ribbon(0, core);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = glow;
  ctx.lineWidth = Math.max(2.5, width * 0.28);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function drawForearm(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  to: Pt,
  skin: string,
  shade: string,
  width: number,
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(from.x + nx * width * 0.55, from.y + ny * width * 0.55);
  ctx.lineTo(to.x + nx * width * 0.95, to.y + ny * width * 0.95);
  ctx.lineTo(to.x - nx * width * 0.95, to.y - ny * width * 0.95);
  ctx.lineTo(from.x - nx * width * 0.55, from.y - ny * width * 0.55);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(from.x + nx * width * 0.12, from.y + ny * width * 0.12);
  ctx.lineTo(to.x + nx * width * 0.18, to.y + ny * width * 0.18);
  ctx.strokeStyle = shade;
  ctx.lineWidth = Math.max(3, width * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawBoxingGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  shade: string,
  rot: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.fillStyle = shade;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  roundGlove(ctx, r * 1.02, r * 0.86, r * 0.16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fill;
  roundGlove(ctx, r * 0.92, r * 0.78, 0);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-r * 0.62, r * 0.1, r * 0.3, r * 0.36, -0.7, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = shade;
  ctx.fillRect(-r * 0.4, r * 0.48, r * 0.8, r * 0.3);
  ctx.strokeRect(-r * 0.4, r * 0.48, r * 0.8, r * 0.3);

  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.16, -r * 0.28, r * 0.3, r * 0.16, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundGlove(ctx: CanvasRenderingContext2D, rx: number, ry: number, oy: number): void {
  ctx.beginPath();
  ctx.ellipse(0, oy, rx, ry, -0.15, 0, Math.PI * 2);
}

function drawImpactBurst(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, heavy: boolean): void {
  ctx.save();
  starBurst(ctx, x, y, r, heavy ? "#ffe14a" : "#fff4c8", heavy ? 12 : 10);
  ctx.strokeStyle = heavy ? "#ff8a1f" : "#7af0ea";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    ctx.fillStyle = i % 2 === 0 ? "#fff4c8" : "#111";
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.2, 3.2, 7, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawClash(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffe14a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  starBurst(ctx, x, y, r * 0.7, "#e8f6ff", 8);
  ctx.restore();
}

function drawWhiff(ctx: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 16 + i * 10);
    ctx.lineTo(tx - 10, ty - 10 + i * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpeedBurst(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const t = 0.12 + i * 0.1;
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, t) + 14, lerp(y0, y1, t) - 20 + i * 3);
    ctx.lineTo(lerp(x0, x1, t) - 18, lerp(y0, y1, t) - 8 + i * 3);
    ctx.stroke();
  }
  ctx.restore();
}
