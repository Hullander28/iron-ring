import { RIVALS } from "../data/roster";
import type { AttackDef, Rival } from "../types";
import { rivalMaxCardio, rivalRegenRate } from "./cardio";

export interface RivalPace {
  bout: number;
  id: string;
  circuit: number;
  idleMin: number;
  idleMax: number;
  openIdle: number;
  feintGap: number;
  bodyChance: number;
  comboChance: number;
  guardChance: number;
  counterChance: number;
  tellMs: number;
  maxCardio: number;
  regen: number;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function boutT(bout: number): number {
  return clamp01((Math.max(1, Math.min(20, bout)) - 1) / 19);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function rivalPace(rival: Rival): RivalPace {
  const t = boutT(rival.bout);
  return {
    bout: rival.bout,
    id: rival.id,
    circuit: rival.circuit,
    idleMin: lerp(0.7, 0.2, t),
    idleMax: lerp(1.02, 0.34, t),
    openIdle: lerp(0.82, 0.32, t),
    feintGap: lerp(0.42, 0.16, t),
    bodyChance: lerp(0.24, 0.42, t),
    comboChance: lerp(0.1, 0.5, t),
    guardChance: lerp(0.12, 0.54, t),
    counterChance: lerp(0.14, 0.58, t),
    tellMs: rival.tellMs,
    maxCardio: rivalMaxCardio(rival),
    regen: rivalRegenRate(rival),
  };
}

export function difficultyCurve(): RivalPace[] {
  return RIVALS.map((rival) => rivalPace(rival));
}

export function restGap(rival: Rival, defended: boolean): number {
  const pace = rivalPace(rival);
  const span = pace.idleMax - pace.idleMin;
  const gap = pace.idleMin + Math.random() * span;
  return defended ? gap + 0.12 : gap;
}

export function isBodyAttack(attack: AttackDef): boolean {
  return attack.height === "low" || attack.kind === "sweep" || attack.kind === "uppercut";
}

export function pickWeightedAttack(list: AttackDef[], rival: Rival, lastHeight: AttackDef["height"] | null): AttackDef {
  if (list.length === 0) throw new Error(`No attacks for ${rival.id}`);
  const pace = rivalPace(rival);
  const bodies = list.filter((a) => isBodyAttack(a) && !a.feint);
  const heads = list.filter((a) => !isBodyAttack(a));
  const wantBody = bodies.length > 0 && (lastHeight !== "low" ? Math.random() < pace.bodyChance : Math.random() < pace.bodyChance * 0.45);
  const pool = wantBody ? bodies : heads.length > 0 ? heads : list;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function shouldGuard(rival: Rival, punchStreak: number): boolean {
  const pace = rivalPace(rival);
  const spam = Math.min(0.22, Math.max(0, punchStreak - 1) * 0.05);
  return Math.random() < Math.min(0.78, pace.guardChance + spam);
}

export function shouldCounter(rival: Rival, scrapGassed: boolean): boolean {
  const pace = rivalPace(rival);
  const chance = scrapGassed ? Math.min(0.86, pace.counterChance + 0.22) : pace.counterChance;
  return Math.random() < chance;
}

export function shouldCombo(rival: Rival, rivalStamina: number, rivalStaminaMax: number): boolean {
  if (rivalStaminaMax <= 0) return false;
  if (rivalStamina / rivalStaminaMax < 0.28) return false;
  return Math.random() < rivalPace(rival).comboChance;
}

export function comboTellScale(rival: Rival): number {
  return rival.circuit >= 3 ? 0.88 : rival.circuit === 2 ? 0.94 : 1;
}

export function punishIdle(rival: Rival): number {
  const pace = rivalPace(rival);
  return Math.max(0.12, pace.idleMin * 0.45);
}
