import type { AttackDef, AttackKind, Pose } from "../types";

export const SCRAP_WINDUP = 0.05;
export const SCRAP_EXTEND = 0.13;
export const SCRAP_IMPACT = SCRAP_WINDUP + SCRAP_EXTEND;
export const SCRAP_FOLLOW = 0.12;
export const SCRAP_PUNCH_DUR = SCRAP_IMPACT + SCRAP_FOLLOW;

export const SUPER_WINDUP = 0.07;
export const SUPER_EXTEND = 0.16;
export const SUPER_IMPACT = SUPER_WINDUP + SUPER_EXTEND;
export const SUPER_FOLLOW = 0.14;
export const SUPER_DUR = SUPER_IMPACT + SUPER_FOLLOW;

export const RIVAL_SWING = 0.4;
export const RIVAL_IMPACT = 0.2;

export type ScrapSwingKind = "jabL" | "jabR" | "body" | "super";
export type RivalOutcome = "pending" | "hit" | "block" | "dodge" | "whiff";
export type SwingPath = "hookL" | "hookR" | "jab" | "body" | "uppercut" | "haymaker" | "overhead";

export interface ScrapSwing {
  kind: ScrapSwingKind;
  resolved: boolean;
  connected: boolean;
  blocked: boolean;
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInCubic(t: number): number {
  const u = clamp(t, 0, 1);
  return u * u * u;
}

export function easeInOut(t: number): number {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
}

export function scrapWindup(kind: ScrapSwingKind): number {
  return kind === "super" ? SUPER_WINDUP : SCRAP_WINDUP;
}

export function scrapImpactAt(kind: ScrapSwingKind): number {
  return kind === "super" ? SUPER_IMPACT : SCRAP_IMPACT;
}

export function scrapSwingDur(kind: ScrapSwingKind): number {
  return kind === "super" ? SUPER_DUR : SCRAP_PUNCH_DUR;
}

export function scrapPoseKind(pose: Pose): ScrapSwingKind | null {
  if (pose === "punchL") return "jabL";
  if (pose === "punchR") return "jabR";
  if (pose === "body") return "body";
  if (pose === "super") return "super";
  return null;
}

export function scrapSwingProgress(kind: ScrapSwingKind, poseT: number): {
  phase: "windup" | "extend" | "follow";
  wind: number;
  extend: number;
  follow: number;
} {
  const windDur = scrapWindup(kind);
  const impact = scrapImpactAt(kind);
  const dur = scrapSwingDur(kind);
  if (poseT < windDur) {
    return { phase: "windup", wind: poseT / windDur, extend: 0, follow: 0 };
  }
  if (poseT < impact) {
    return { phase: "extend", wind: 1, extend: (poseT - windDur) / (impact - windDur), follow: 0 };
  }
  return {
    phase: "follow",
    wind: 1,
    extend: 1,
    follow: clamp((poseT - impact) / Math.max(0.001, dur - impact), 0, 1),
  };
}

export function rivalSwingProgress(poseT: number): { swing: number; follow: number; live: number } {
  if (poseT <= RIVAL_IMPACT) {
    const swing = easeOutCubic(poseT / RIVAL_IMPACT);
    return { swing, follow: 0, live: swing };
  }
  const follow = clamp((poseT - RIVAL_IMPACT) / (RIVAL_SWING - RIVAL_IMPACT), 0, 1);
  return { swing: 1, follow, live: 1 - easeInCubic(follow) * 0.35 };
}

export function swingPathFor(attack: AttackDef | null): SwingPath {
  if (!attack) return "jab";
  const kind: AttackKind = attack.kind;
  if (kind === "haymaker" || kind === "slam" || kind === "charge") return attack.height === "overhead" ? "overhead" : "haymaker";
  if (kind === "uppercut") return "uppercut";
  if (attack.height === "overhead" || kind === "dive") return "overhead";
  if (attack.height === "low" || kind === "sweep") return "body";
  if (kind === "hook" || kind === "dash") return attack.side === "right" ? "hookR" : "hookL";
  if (attack.side === "left") return "hookL";
  if (attack.side === "right") return "hookR";
  return "jab";
}

export function isHeavySwing(attack: AttackDef | null): boolean {
  if (!attack) return false;
  return attack.kind === "haymaker" || attack.kind === "slam" || attack.kind === "charge" || attack.damage >= 16;
}

export function defenseOutcome(pose: Pose): RivalOutcome {
  if (pose === "dodgeL" || pose === "dodgeR" || pose === "duck") return "dodge";
  if (pose === "block" || pose === "blockLow") return "block";
  return "whiff";
}
