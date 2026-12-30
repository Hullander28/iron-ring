import { INK, starBurst } from "./primitives";
import { scrapGloveTip } from "./scrap";
import {
  clamp,
  easeOutCubic,
  isHeavySwing,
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
    left: { x: x - layout.rivalH * 0.2, y: layout.rivalFeet - layout.rivalH * 0.64 },
    right: { x: x + layout.rivalH * 0.18, y: layout.rivalFeet - layout.rivalH * 0.62 },
    chest: { x: x - layout.rivalH * 0.06, y: layout.rivalFeet - layout.rivalH * 0.54 },
    hip: { x: x - layout.rivalH * 0.08, y: layout.rivalFeet - layout.rivalH * 0.34 },
  };
}

export function drawScrapSwingFx(
  ctx: CanvasRenderingContext2D,
  layout: FightLayout,
  kind: ScrapSwingKind,
  pose: Pose,
  poseT: number,
  t: number,
  connected: boolean,
  blocked: boolean,
): void {
  const prog = scrapSwingProgress(kind, poseT);
  if (prog.phase === "windup") return;

  const body = kind === "body";
  const superHit = kind === "super";
  const tip = scrapGloveTip(layout.scrapX, layout.scrapFeet, layout.scrapH, pose, poseT, t, false, layout.portrait, {
    w: layout.w,
    rivalX: layout.rivalX,
    rivalH: layout.rivalH,
    shift: layout.shift,
  });
  if (!tip) return;

  const reach = prog.phase === "extend" ? easeOutCubic(prog.extend) : 1 - prog.follow * 0.65;
  const dir = scrapPunchDir(kind);
  const len = layout.scrapH * (superHit ? 0.52 : body ? 0.36 : 0.44) * (0.55 + reach * 0.45);
  const tail: Pt = {
    x: tip.x - dir.x * len,
    y: tip.y - dir.y * len,
  };
  const ctrl: Pt = {
    x: (tip.x + tail.x) * 0.5 + dir.y * len * (superHit ? 0.55 : 0.46),
    y: (tip.y + tail.y) * 0.5 - dir.x * len * (superHit ? 0.28 : body ? -0.34 : 0.48),
  };

  drawWindCrescent(
    ctx,
    tail,
    ctrl,
    tip,
    layout.scrapH * (superHit ? 0.026 : 0.018),
    superHit ? "rgba(255, 168, 48, 0.42)" : "rgba(90, 230, 224, 0.32)",
    superHit ? "rgba(255, 244, 190, 0.78)" : "rgba(244, 255, 254, 0.74)",
    0.7 + reach * 0.22,
  );

  if (prog.phase === "follow" && prog.follow < 0.42 && (connected || blocked)) {
    const anchors = rivalAnchors(layout);
    const rivalNear = layout.rivalX + layout.shift - layout.rivalH * (body ? 0.2 : 0.16);
    const hit = {
      x: Math.max(tip.x, rivalNear),
      y: body ? tip.y : superHit ? Math.min(tip.y, anchors.chest.y) : tip.y,
    };
    if (blocked) drawClash(ctx, hit.x, hit.y, layout.rivalH * 0.12, "#9ad8ff");
    else drawImpactBurst(ctx, hit.x, hit.y, layout.rivalH * (superHit ? 0.16 : 0.11), superHit);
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
  const whip = Math.max(0.18, prog.swing);
  const tip = pointOnPath(path, start, aimed, whip, layout);
  const tailT = Math.max(0, whip - (heavy ? 0.72 : 0.58));
  const tail = pointOnPath(path, start, aimed, tailT, layout);
  const ctrl = controlFor(path, start, aimed, layout);

  drawWindCrescent(
    ctx,
    tail,
    ctrl,
    tip,
    layout.rivalH * (heavy ? 0.038 : 0.028),
    hexAlpha(rival.look.gloves, 0.32),
    "rgba(255,255,255,0.82)",
    0.62 + whip * 0.3,
  );

  if (poseT >= 0.28 && outcome && outcome !== "pending") {
    if (outcome === "block") drawClash(ctx, aimed.x, aimed.y, layout.scrapH * 0.11, "#9ad8ff");
    else if (outcome === "hit") drawImpactBurst(ctx, aimed.x, aimed.y, layout.scrapH * 0.12, heavy);
    else drawWhiffArc(ctx, tail, ctrl, tip, rival.look.gloves);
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

function scrapPunchDir(kind: ScrapSwingKind): Pt {
  if (kind === "super") return { x: 0.62, y: -0.78 };
  if (kind === "body") return { x: 0.92, y: 0.38 };
  if (kind === "jabL") return { x: 0.96, y: 0.08 };
  return { x: 0.9, y: -0.28 };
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
  if (path === "hookL") return { x: midX - layout.w * 0.04, y: midY - layout.h * 0.14 };
  if (path === "hookR") return { x: midX + layout.w * 0.06, y: midY - layout.h * 0.16 };
  if (path === "haymaker") return { x: midX + layout.w * 0.1, y: Math.min(start.y, end.y) - layout.h * 0.2 };
  if (path === "body") return { x: midX, y: Math.max(start.y, end.y) + layout.h * 0.12 };
  if (path === "uppercut") return { x: midX - layout.w * 0.04, y: Math.max(start.y, end.y) + layout.h * 0.1 };
  if (path === "overhead") return { x: midX, y: Math.min(start.y, end.y) - layout.h * 0.16 };
  return { x: midX, y: midY - layout.h * 0.05 };
}

function pointOnPath(path: SwingPath, start: Pt, end: Pt, t: number, layout: FightLayout): Pt {
  const p = quad(start, controlFor(path, start, end, layout), end, clamp(t, 0, 1));
  return { x: clamp(p.x, 12, layout.w - 12), y: clamp(p.y, 12, layout.h - 12) };
}

function quad(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

function drawWindCrescent(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  ctrl: Pt,
  to: Pt,
  width: number,
  tint: string,
  core: string,
  alpha: number,
): void {
  const steps = 26;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = quad(from, ctrl, to, t);
    const p2 = quad(from, ctrl, to, Math.min(1, t + 0.02));
    const dx = p2.x - p.x;
    const dy = p2.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const taper = Math.sin(Math.PI * t) ** 0.72;
    const w = width * taper;
    const nx = (-dy / len) * w;
    const ny = (dx / len) * w;
    left.push({ x: p.x + nx, y: p.y + ny });
    right.push({ x: p.x - nx, y: p.y - ny });
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.22, tint);
  grad.addColorStop(0.62, core);
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.beginPath();
  ctx.moveTo(left[0]!.x, left[0]!.y);
  for (const p of left) ctx.lineTo(p.x, p.y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i]!.x, right[i]!.y);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = core;
  ctx.lineWidth = Math.max(1.4, width * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, to.x, to.y);
  ctx.stroke();
  ctx.restore();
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

function drawWhiffArc(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  ctrl: Pt,
  to: Pt,
  color: string,
): void {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, to.x + 18, to.y + 8);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(from.x + 6, from.y - 8);
  ctx.quadraticCurveTo(ctrl.x + 8, ctrl.y - 6, to.x + 28, to.y);
  ctx.stroke();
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
