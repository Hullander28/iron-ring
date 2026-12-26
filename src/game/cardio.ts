import type { AttackDef, Rival, SaveData } from "../types";
import { maxStamina } from "../save";

export const GASSED_RECOVER = 0.28;
export const CARDIO_LOCK = 0;
export const GOLD_GUARD_BONUS = 12;

export const JAB_COST = 10;
export const BODY_COST = 16;
export const SUPER_COST = 26;
export const DODGE_COST = 5;
export const BLOCK_HIT_COST = 9;
export const BLOCK_HOLD_DRAIN = 0;
export const TRAY_EXTRA = 6;
export const BODY_SAP = 18;

export const OPEN_REGEN = 26;
export const BLOCK_REGEN = 18;
export const GASSED_REGEN_MUL = 1.2;

export function scrapMaxCardio(save: SaveData): number {
  return maxStamina(save) + (save.equipped.wraps === "gold-guard" ? GOLD_GUARD_BONUS : 0);
}

export function rivalMaxCardio(rival: Rival): number {
  return Math.round(110 + rival.bout * 2.6 + rival.hp * 0.05);
}

export function scrapRegenRate(save: SaveData, blocking: boolean, supps: string[], gassed = false): number {
  const train = 1 + save.training.stamina * 0.08;
  const electro = supps.includes("electro") ? 1.3 : 1;
  const base = blocking ? BLOCK_REGEN : OPEN_REGEN;
  const gassedMul = gassed ? GASSED_REGEN_MUL : 1;
  return base * train * electro * gassedMul;
}

export function rivalRegenRate(rival: Rival): number {
  return 15.5 + rival.bout * 0.62;
}

export function rivalAttackCost(attack: AttackDef | null): number {
  if (!attack) return 12;
  if (attack.feint || attack.kind === "feint") return 6;
  if (attack.kind === "jab") return 11;
  if (attack.kind === "flurry") return 8;
  if (attack.kind === "hook" || attack.kind === "dash" || attack.kind === "sweep") return 15;
  if (attack.kind === "shout" || attack.kind === "counter") return 12;
  return 18;
}

export function bodySapAmount(save: SaveData, rivalGuarding: boolean): number {
  let sap = BODY_SAP;
  if (save.equipped.wraps === "coach-tape") sap *= rivalGuarding ? 1.2 : 1.08;
  return sap;
}

export function blockHitCost(save: SaveData, damage: number, rivalId: string): number {
  let cost = BLOCK_HIT_COST;
  if (save.equipped.attire === "harbor" && damage >= 15) cost *= 0.85;
  if (rivalId === "moe") cost *= 1.35;
  return cost;
}

export function recoverThreshold(max: number): number {
  return max * GASSED_RECOVER;
}

export function cardioRatio(value: number, max: number): number {
  if (max <= 0) return 0;
  return Math.max(0, Math.min(1, value / max));
}

export function scrapCanRegen(punching: boolean, absorbingHit: boolean): boolean {
  return !punching && !absorbingHit;
}

export function rivalCanRegen(pose: string): boolean {
  return pose !== "attack" && pose !== "hit";
}
