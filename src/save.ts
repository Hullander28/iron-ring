import { STARTER_OWNED } from "./data/shop";
import type { Equipped, SaveData, Training } from "./types";

const KEY = "iron-ring-save-v1";

export function defaultSave(): SaveData {
  return {
    cash: 80,
    unlockedBout: 1,
    cleared: Array.from({ length: 20 }, () => false),
    training: { power: 0, footwork: 0, stamina: 0, mitt: 0, ko: 0 },
    owned: [...STARTER_OWNED],
    equipped: { gloves: "gym-tape", boots: "sneakers", attire: "teal-kit", wraps: "cotton" },
    muteSfx: false,
    muteMusic: false,
    practice: false,
    seenTutorial: false,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      training: { ...base.training, ...(parsed.training ?? {}) } as Training,
      equipped: { ...base.equipped, ...(parsed.equipped ?? {}) } as Equipped,
      owned: parsed.owned?.length ? parsed.owned : base.owned,
      cleared: parsed.cleared?.length === 20 ? parsed.cleared : base.cleared,
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(save: SaveData): void {
  localStorage.setItem(KEY, JSON.stringify(save));
}

export function maxStamina(save: SaveData): number {
  const t = save.training.stamina;
  return 6 + (t >= 2 ? 1 : 0) + (t >= 4 ? 1 : 0) + (t >= 5 ? 1 : 0);
}

export function powerMul(save: SaveData): number {
  return 1 + save.training.power * 0.08;
}

export function counterMul(save: SaveData): number {
  return 1 + save.training.mitt * 0.1;
}

export function koFillMul(save: SaveData): number {
  return 1 + save.training.ko * 0.08;
}

export function superMul(save: SaveData): number {
  return 1 + save.training.ko * 0.04;
}

export function perfectWindow(save: SaveData): number {
  return 0.16 + save.training.footwork * 0.03;
}

export function dodgeRecover(save: SaveData): number {
  const snap = save.equipped.boots === "hightops" ? 0.9 : 1;
  return Math.max(0.12, (0.28 - save.training.footwork * 0.024) * snap);
}

export function stunBonus(save: SaveData): number {
  return save.training.mitt * 0.04;
}

export function chipMul(save: SaveData): number {
  return 1 - save.training.stamina * 0.06;
}
