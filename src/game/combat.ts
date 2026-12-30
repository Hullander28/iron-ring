import { rivalByBout } from "../data/roster";
import {
  chipMul,
  counterMul,
  dodgeRecover,
  koFillMul,
  perfectWindow,
  powerMul,
  stunBonus,
  superMul,
} from "../save";
import type { AttackDef, FightStats, Pose, Rival, SaveData } from "../types";
import type { Action } from "../input";
import {
  COMBO_WINDOW,
  HIT_REACT,
  KD_FALL,
  RIVAL_IMPACT,
  RIVAL_SWING,
  comboMeterGain,
  defenseOutcome,
  scrapImpactAt,
  scrapPoseKind,
  scrapSwingDur,
  type RivalOutcome,
  type ScrapSwing,
} from "./anim";
import {
  BODY_COST,
  DODGE_COST,
  JAB_COST,
  SUPER_COST,
  TRAY_EXTRA,
  blockHitCost,
  bodySapAmount,
  recoverThreshold,
  rivalAttackCost,
  rivalCanRegen,
  rivalMaxCardio,
  rivalRegenRate,
  scrapCanRegen,
  scrapMaxCardio,
  scrapRegenRate,
} from "./cardio";
import {
  comboTellScale,
  pickWeightedAttack,
  punishIdle,
  restGap,
  rivalPace,
  shouldCombo,
  shouldCounter,
  shouldGuard,
} from "./ai";

export type ActionResult = "ok" | "gassed" | "ignored";

export type FightPhase =
  | "intro"
  | "fight"
  | "hitstop"
  | "knockdown"
  | "count"
  | "roundend"
  | "boutend";

export interface Floater {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
}

export interface CombatState {
  rival: Rival;
  practice: boolean;
  phase: FightPhase;
  round: number;
  clock: number;
  scrapHp: number;
  scrapMax: number;
  rivalHp: number;
  rivalMax: number;
  stamina: number;
  staminaMax: number;
  rivalStamina: number;
  rivalStaminaMax: number;
  scrapGassed: boolean;
  rivalGassed: boolean;
  scrapCardioLock: number;
  rivalCardioLock: number;
  gassedDenyT: number;
  ko: number;
  scrapPose: Pose;
  rivalPose: Pose;
  scrapPoseT: number;
  rivalPoseT: number;
  attack: AttackDef | null;
  attackT: number;
  tellDur: number;
  hitsLeft: number;
  hitIndex: number;
  defended: boolean;
  perfect: boolean;
  counterT: number;
  superWindow: number;
  hitstop: number;
  shake: number;
  flash: number;
  tellFlash: number;
  count: number;
  countT: number;
  kdWho: "scrap" | "rival" | null;
  scrapKd: number;
  rivalKd: number;
  idleT: number;
  rivalGuardT: number;
  scrapPunchStreak: number;
  scrapPunchIdleT: number;
  combo: number;
  comboT: number;
  comboBest: number;
  lastAttackHeight: AttackDef["height"] | null;
  tutorial: string;
  trash: string;
  trashT: number;
  floaters: Floater[];
  spiceBlur: number;
  hazardX: number;
  hazardT: number;
  heat: number;
  phase2: boolean;
  lastPlayerMove: Action | null;
  scrapSwing: ScrapSwing | null;
  rivalOutcome: RivalOutcome | null;
  rivalResolved: boolean;
  holdDefense: boolean;
  hitsThisRound: number;
  ironChinLeft: number;
  titanUsed: boolean;
  secondWind: boolean;
  saltsBoost: boolean;
  activeSupps: string[];
  stats: FightStats;
  message: string;
  winner: "scrap" | "rival" | null;
  firstDodgeRound: boolean;
}

export function createFight(bout: number, save: SaveData, practice: boolean, supps: string[]): CombatState {
  const rival = { ...rivalByBout(bout), attacks: rivalByBout(bout).attacks.map((a) => ({ ...a })), look: { ...rivalByBout(bout).look, extras: [...rivalByBout(bout).look.extras] } };
  const stam = scrapMaxCardio(save);
  const rivalStam = rivalMaxCardio(rival);
  const hp = 100 + save.training.stamina * 4;
  const koStart = supps.includes("adrenaline") ? 35 : 0;
  return {
    rival,
    practice,
    phase: "intro",
    round: 1,
    clock: 90,
    scrapHp: hp,
    scrapMax: hp,
    rivalHp: rival.hp,
    rivalMax: rival.hp,
    stamina: stam,
    staminaMax: stam,
    rivalStamina: rivalStam,
    rivalStaminaMax: rivalStam,
    scrapGassed: false,
    rivalGassed: false,
    scrapCardioLock: 0,
    rivalCardioLock: 0,
    gassedDenyT: 0,
    ko: koStart,
    scrapPose: "guard",
    rivalPose: "idle",
    scrapPoseT: 0,
    rivalPoseT: 0,
    attack: null,
    attackT: 0,
    tellDur: rival.tellMs / 1000,
    hitsLeft: 0,
    hitIndex: 0,
    defended: false,
    perfect: false,
    counterT: 0,
    superWindow: 0,
    hitstop: 0,
    shake: 0,
    flash: 0,
    tellFlash: 0,
    count: 0,
    countT: 0,
    kdWho: null,
    scrapKd: 0,
    rivalKd: 0,
    idleT: rivalPace(rival).openIdle,
    rivalGuardT: 0,
    scrapPunchStreak: 0,
    scrapPunchIdleT: 0,
    combo: 0,
    comboT: 0,
    comboBest: 0,
    lastAttackHeight: null,
    tutorial: bout === 1 ? "WATCH THE TELL!" : "",
    trash: rival.trash[0] ?? "",
    trashT: 2.4,
    floaters: [],
    spiceBlur: 0,
    hazardX: 0,
    hazardT: 0,
    heat: 0,
    phase2: false,
    lastPlayerMove: null,
    scrapSwing: null,
    rivalOutcome: null,
    rivalResolved: false,
    holdDefense: false,
    hitsThisRound: 0,
    ironChinLeft: supps.includes("chin") ? 3 : 0,
    titanUsed: false,
    secondWind: save.equipped.attire === "iron-band",
    saltsBoost: false,
    activeSupps: supps,
    stats: {
      hitsTaken: 0,
      knockdownsDealt: 0,
      knockdownsTaken: 0,
      perfects: 0,
      usedSuper: false,
      noHitRounds: 0,
      round: 1,
      won: false,
      tko: false,
      round1Ko: false,
      cleanKo: false,
    },
    message: "ROUND 1",
    winner: null,
    firstDodgeRound: true,
  };
}

function tellDuration(s: CombatState, _save: SaveData): number {
  let ms = s.rival.tellMs;
  if (s.phase2) ms *= 0.82;
  if (s.activeSupps.includes("focus")) ms += 120;
  return ms / 1000;
}

function pickAttack(s: CombatState): AttackDef {
  const list = s.rival.attacks.filter((a) => {
    if (s.rival.id === "magnus" && a.id === "feint" && !s.phase2) return false;
    if (s.rival.id === "shen" && a.id === "wait") return true;
    return true;
  });
  if (s.rival.id === "shade" && s.lastPlayerMove) {
    if (s.lastPlayerMove === "jabL") return list.find((a) => a.side === "left") ?? list[0]!;
    if (s.lastPlayerMove === "jabR") return list.find((a) => a.side === "right") ?? list[0]!;
    if (s.lastPlayerMove === "body" || s.lastPlayerMove === "super") return list.find((a) => a.kind === "uppercut") ?? list[0]!;
  }
  if (s.rival.id === "pip" && s.heat > 0) {
    const flurry = list.find((a) => a.kind === "flurry");
    if (flurry && Math.random() < 0.55) return { ...flurry, hits: Math.min(5, 3 + s.heat) };
  }
  if (s.scrapGassed || s.scrapPunchStreak >= 3) {
    const punish = list.find((a) => !a.feint && (a.height === "low" || a.kind === "hook" || a.kind === "haymaker"));
    if (punish && Math.random() < 0.55 + rivalPace(s.rival).counterChance * 0.3) return punish;
  }
  return pickWeightedAttack(list, s.rival, s.lastAttackHeight);
}

function startTell(s: CombatState, save: SaveData): void {
  s.attack = pickAttack(s);
  s.lastAttackHeight = s.attack.height;
  s.rivalGuardT = 0;
  s.tellDur = tellDuration(s, save) * (s.attack.tellScale ?? 1);
  s.attackT = s.tellDur;
  s.hitsLeft = comboHits(s);
  s.hitIndex = 0;
  s.defended = false;
  s.perfect = false;
  s.rivalPose = "tell";
  s.rivalPoseT = 0;
  s.tellFlash = 1;
  s.trash = s.rival.trash[Math.floor(Math.random() * s.rival.trash.length)] ?? s.trash;
  s.trashT = 1.6;
  if (s.rival.bout === 1) {
    if (s.attack.side === "left") s.tutorial = "DODGE RIGHT!";
    else if (s.attack.side === "right") s.tutorial = "DODGE LEFT!";
    else if (s.attack.height === "low") s.tutorial = "BLOCK BODY! DOWN";
    else if (s.attack.height === "overhead") s.tutorial = "DODGE OR DOWN!";
    else s.tutorial = "BLOCK HEAD! UP";
  } else if (s.attack.feint) {
    s.tutorial = s.rival.id === "pete" ? "WAIT FOR THE GLOW!" : "WAIT FOR THE REAL TELL!";
  } else {
    s.tutorial = "";
  }
}

function addFloater(s: CombatState, text: string, color: string, x = 0.62, y = 0.38): void {
  s.floaters.push({ text, x, y, color, life: 0.7 });
}

function gasScrap(s: CombatState): void {
  if (s.scrapGassed) return;
  s.scrapGassed = true;
  s.stamina = 0;
  addFloater(s, "GASSED!", "#ff8a1f", 0.3, 0.52);
}

function gasRival(s: CombatState): void {
  if (s.rivalGassed) return;
  s.rivalGassed = true;
  s.rivalStamina = 0;
  addFloater(s, "TIRED!", "#9ad8ff", 0.62, 0.34);
  if (s.rivalPose === "tell" || (!s.attack && (s.rivalPose === "idle" || s.rivalPose === "guard"))) {
    s.attack = null;
    s.rivalPose = "idle";
    s.tellFlash = 0;
    s.idleT = rivalPace(s.rival).openIdle;
  }
}

function drainScrapCardio(s: CombatState, amt: number): void {
  if (amt <= 0 || s.scrapGassed) return;
  s.stamina = clampCardio(s.stamina - amt, s.staminaMax);
  s.scrapCardioLock = 0;
  if (s.stamina <= 0) gasScrap(s);
}

function drainRivalCardio(s: CombatState, amt: number): void {
  if (amt <= 0 || s.rivalGassed) return;
  s.rivalStamina = clampCardio(s.rivalStamina - amt, s.rivalStaminaMax);
  s.rivalCardioLock = 0;
  if (s.rivalStamina <= 0) gasRival(s);
}

function scrapPunching(s: CombatState): boolean {
  return scrapPoseKind(s.scrapPose) !== null;
}

function clampCardio(value: number, max: number): number {
  if (!Number.isFinite(max) || max <= 0) return 0;
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, value));
}

function cancelScrapSwing(s: CombatState): void {
  s.scrapSwing = null;
}

function scrapSwingBusy(s: CombatState): boolean {
  if (!s.scrapSwing || s.scrapSwing.resolved) return false;
  if (!scrapPunching(s)) {
    s.scrapSwing = null;
    return false;
  }
  return true;
}

function tickCardio(s: CombatState, save: SaveData, dt: number, blocking: boolean): void {
  s.staminaMax = Number.isFinite(s.staminaMax) && s.staminaMax > 0 ? s.staminaMax : 1;
  s.rivalStaminaMax = Number.isFinite(s.rivalStaminaMax) && s.rivalStaminaMax > 0 ? s.rivalStaminaMax : 1;
  s.stamina = clampCardio(s.stamina, s.staminaMax);
  s.rivalStamina = clampCardio(s.rivalStamina, s.rivalStaminaMax);
  s.scrapCardioLock = Math.max(0, s.scrapCardioLock - dt);
  s.rivalCardioLock = Math.max(0, s.rivalCardioLock - dt);
  s.gassedDenyT = Math.max(0, s.gassedDenyT - dt);
  if (s.stamina <= 0) gasScrap(s);
  if (s.rivalStamina <= 0) gasRival(s);

  if (scrapCanRegen(scrapPunching(s), s.scrapPose === "hit")) {
    s.stamina = clampCardio(
      s.stamina + dt * scrapRegenRate(save, blocking, s.activeSupps, s.scrapGassed),
      s.staminaMax,
    );
  }

  if (rivalCanRegen(s.rivalPose)) {
    const tiredMul = s.rivalGassed ? 1.15 : 1;
    s.rivalStamina = clampCardio(s.rivalStamina + dt * rivalRegenRate(s.rival) * tiredMul, s.rivalStaminaMax);
  }

  if (s.scrapGassed && s.stamina >= recoverThreshold(s.staminaMax)) {
    s.scrapGassed = false;
    addFloater(s, "SECOND AIR!", "#3ad06a", 0.3, 0.52);
  }
  if (s.rivalGassed && s.rivalStamina >= recoverThreshold(s.rivalStaminaMax)) {
    s.rivalGassed = false;
    s.idleT = Math.min(s.idleT, punishIdle(s.rival));
  }
}

function comboHits(s: CombatState): number {
  const base = s.attack?.hits ?? 1;
  if (s.attack?.feint) return 1;
  if (base > 1) {
    const extra = s.rival.circuit >= 4 ? 1 : s.rival.circuit >= 3 && Math.random() < 0.45 ? 1 : 0;
    return Math.min(5, base + extra);
  }
  if (s.rival.circuit >= 2 && Math.random() < rivalPace(s.rival).comboChance * 0.55) return 2;
  if (s.rival.circuit >= 3 && Math.random() < rivalPace(s.rival).comboChance * 0.35) return 3;
  return 1;
}

function maybeRivalGuard(s: CombatState): void {
  if (s.attack || s.rivalGassed) return;
  if (s.rivalPose !== "idle" && s.rivalPose !== "guard") return;
  if (s.rival.id === "moe" || s.rival.id === "shen") {
    s.rivalPose = "guard";
    s.rivalGuardT = Math.max(s.rivalGuardT, 0.4);
    return;
  }
  if (shouldGuard(s.rival, s.scrapPunchStreak)) {
    s.rivalPose = "guard";
    s.rivalGuardT = 0.38 + rivalPace(s.rival).guardChance * 0.28;
  }
}


export function refillScrapCardio(s: CombatState): void {
  s.stamina = s.staminaMax;
  s.scrapGassed = false;
  s.scrapCardioLock = 0;
}

function resetCombo(s: CombatState): void {
  s.combo = 0;
  s.comboT = 0;
}

function fillMeter(s: CombatState, save: SaveData, add: number): void {
  let gain = add * koFillMul(save);
  if (save.equipped.gloves === "brass" && add >= 16) gain *= 1.12;
  if (save.equipped.boots === "neon-laces" && add >= 16) gain += 4;
  s.ko = Math.min(100, s.ko + gain);
}

function fillKo(s: CombatState, save: SaveData, perfect: boolean): void {
  fillMeter(s, save, perfect ? 18 : 9);
}

function landComboHit(s: CombatState, save: SaveData, counter: boolean): void {
  s.combo += 1;
  s.comboT = COMBO_WINDOW;
  s.comboBest = Math.max(s.comboBest, s.combo);
  fillMeter(s, save, comboMeterGain(s.combo, counter, s.perfect && counter));
}

function hurtScrap(s: CombatState, save: SaveData, dmg: number): void {
  let d = dmg * s.rival.power;
  if (s.ironChinLeft > 0) {
    d *= 0.6;
    s.ironChinLeft--;
  }
  if (save.equipped.gloves === "titan" && !s.titanUsed) {
    d *= 0.5;
    s.titanUsed = true;
  }
  if (s.secondWind && s.scrapHp - d <= 0) {
    s.scrapHp = 1;
    s.secondWind = false;
    s.ko = Math.min(100, s.ko + 40);
    addFloater(s, "SECOND WIND!", "#f0c84a", 0.3, 0.55);
    return;
  }
  s.scrapHp = Math.max(0, s.scrapHp - d);
  s.stats.hitsTaken++;
  s.hitsThisRound++;
  resetCombo(s);
  cancelScrapSwing(s);
  s.scrapPose = "hit";
  s.scrapPoseT = 0;
  s.shake = 10;
  s.flash = 0.25;
  if (s.rival.id === "pip") s.heat = Math.min(2, s.heat + 1);
  if (s.rival.id === "pip" && s.attack?.id === "spice") s.spiceBlur = 1.2;
  if (s.scrapHp <= 0) knockdown(s, "scrap");
}

function resumeRivalAfterStun(s: CombatState): void {
  if (s.attack && !s.rivalResolved) {
    s.rivalPose = "tell";
    s.rivalPoseT = 0;
    s.tellFlash = Math.max(s.tellFlash, 0.7);
    return;
  }
  if (s.attack && s.rivalResolved) {
    s.rivalPose = "attack";
    s.rivalPoseT = 0;
    return;
  }
  s.rivalPose = "idle";
}

function hurtRival(s: CombatState, _save: SaveData, dmg: number, superHit: boolean): void {
  let d = dmg;
  if (s.rival.superOnlyKd && !superHit) d = Math.min(d, Math.max(0, s.rivalHp - 1));
  s.rivalHp = Math.max(s.rival.superOnlyKd && !superHit ? 1 : 0, s.rivalHp - d);
  s.rivalPose = "hit";
  s.rivalPoseT = 0;
  s.hitstop = superHit ? 0.16 : 0.08;
  s.shake = superHit ? 16 : 8;
  s.flash = superHit ? 0.4 : 0.18;
  if (s.rival.id === "moe" && !superHit) s.rival.tellMs = Math.max(700, s.rival.tellMs - 40);
  if (s.rival.id === "pip") s.heat = Math.max(0, s.heat - 1);
  const canKd = superHit || !s.rival.superOnlyKd;
  const open = s.superWindow > 0 || s.rival.bout === 1;
  if (canKd && (s.rivalHp <= 0 || (superHit && open))) {
    knockdown(s, "rival");
  } else if (superHit && !open) {
    addFloater(s, "TOO EARLY!", "#ff8a1f");
    s.rivalHp = Math.min(s.rivalMax, s.rivalHp + d * 0.5);
  }
}

function knockdown(s: CombatState, who: "scrap" | "rival"): void {
  s.phase = "knockdown";
  s.kdWho = who;
  s.count = 0;
  s.countT = 0;
  s.attack = null;
  s.scrapSwing = null;
  s.rivalOutcome = null;
  s.rivalResolved = false;
  s.holdDefense = false;
  s.tutorial = "";
  s.tellFlash = 0;
  s.shake = 18;
  s.flash = 0.14;
  if (who === "rival") {
    s.rivalPose = "knockdown";
    s.rivalPoseT = 0;
    s.rivalHp = 0;
    if (s.scrapPose !== "knockdown" && s.scrapPose !== "hit") s.scrapPose = "guard";
    s.stats.knockdownsDealt++;
    s.rivalKd++;
    if (s.rival.id === "magnus") s.phase2 = true;
    addFloater(s, "DOWN!", "#ffe14a", 0.55, 0.32);
  } else {
    s.scrapPose = "knockdown";
    s.scrapPoseT = 0;
    s.scrapHp = 0;
    s.stats.knockdownsTaken++;
    s.scrapKd++;
    s.rivalPose = "guard";
    s.rivalPoseT = 0;
    addFloater(s, "SCRAP DOWN!", "#ff6a6a", 0.3, 0.55);
  }
}

function getUp(s: CombatState, _save: SaveData): void {
  if (!s.kdWho) return;
  if (s.kdWho === "rival") {
    if (s.rivalKd >= 3) {
      endBout(s, "scrap", true);
      return;
    }
    s.rivalHp = s.rivalMax * 0.42;
    s.rivalPose = "dazed";
    s.rivalPoseT = 0;
  } else {
    if (s.scrapKd >= 3) {
      endBout(s, "rival", true);
      return;
    }
    s.scrapHp = s.scrapMax * 0.45;
    s.scrapPose = "dazed";
    s.scrapPoseT = 0;
    s.rivalPose = "guard";
    s.rivalPoseT = 0;
    if (s.activeSupps.includes("adrenaline")) s.ko = Math.max(s.ko, 35);
  }
  s.phase = "fight";
  s.kdWho = null;
  s.scrapSwing = null;
  s.holdDefense = false;
  s.idleT = restGap(s.rival, false);
  s.message = "";
}

function endRound(s: CombatState): void {
  if (s.hitsThisRound === 0) s.stats.noHitRounds++;
  if (s.round >= 3) {
    const scrapScore = s.scrapHp + s.rivalKd * 20;
    const rivalScore = s.rivalHp + s.scrapKd * 20;
    endBout(s, scrapScore >= rivalScore ? "scrap" : "rival", false);
    return;
  }
  s.phase = "roundend";
  s.message = "CORNER";
}

function endBout(s: CombatState, winner: "scrap" | "rival", tko: boolean): void {
  s.phase = "boutend";
  s.winner = winner;
  s.stats.won = winner === "scrap";
  s.stats.tko = tko;
  s.stats.round = s.round;
  s.stats.round1Ko = winner === "scrap" && s.round === 1 && tko;
  s.stats.cleanKo = winner === "scrap" && tko && s.stats.hitsTaken === 0;
  s.scrapPose = winner === "scrap" ? "victory" : "knockdown";
  s.rivalPose = winner === "rival" ? "victory" : "knockdown";
  s.scrapPoseT = winner === "scrap" ? 0 : KD_FALL + 0.45;
  s.rivalPoseT = winner === "rival" ? 0 : KD_FALL + 0.2;
  s.message = winner === "scrap" ? (tko ? "TKO!" : "DECISION!") : "YOU LOSE";
}

export function startRound(s: CombatState, save: SaveData): void {
  s.round += s.phase === "roundend" ? 1 : 0;
  s.phase = "fight";
  s.clock = 90;
  s.hitsThisRound = 0;
  s.titanUsed = false;
  s.firstDodgeRound = true;
  s.staminaMax = scrapMaxCardio(save);
  s.stamina = s.staminaMax;
  s.scrapGassed = false;
  s.scrapCardioLock = 0;
  s.rivalStaminaMax = rivalMaxCardio(s.rival);
  s.rivalStamina = s.rivalStaminaMax;
  s.rivalGassed = false;
  s.rivalCardioLock = 0;
  s.gassedDenyT = 0;
  s.scrapPose = "guard";
  s.rivalPose = "idle";
  s.idleT = rivalPace(s.rival).openIdle;
  s.rivalGuardT = 0;
  s.scrapPunchStreak = 0;
  s.scrapPunchIdleT = 0;
  s.combo = 0;
  s.comboT = 0;
  s.lastAttackHeight = null;
  s.message = `ROUND ${s.round}`;
  s.attack = null;
  s.scrapSwing = null;
  s.rivalOutcome = null;
  s.rivalResolved = false;
  s.holdDefense = false;
  if (s.saltsBoost) s.saltsBoost = true;
}

export function beginFight(s: CombatState): void {
  s.phase = "fight";
  s.message = "FIGHT!";
  s.idleT = rivalPace(s.rival).openIdle;
}

function defendOk(s: CombatState, _save: SaveData, action: Action): boolean {
  const a = s.attack;
  if (!a || a.feint) return false;
  if (a.kind === "hazard") {
    if (action === "dodgeL" && s.hazardX > 0.5) return true;
    if (action === "dodgeR" && s.hazardX <= 0.5) return true;
    return false;
  }
  if (a.height === "low" || a.kind === "sweep" || a.kind === "uppercut") {
    if (action === "duck" || action === "blockLow") return action === "duck" || !a.unblockable;
    if (action === "dodgeL" || action === "dodgeR") return true;
    return false;
  }
  if (a.height === "overhead" || a.unblockable) {
    if (action === "duck" || action === "blockLow") return true;
    if (a.side === "left" && action === "dodgeR") return true;
    if (a.side === "right" && action === "dodgeL") return true;
    if (a.side === "center" && (action === "dodgeL" || action === "dodgeR")) return true;
    return false;
  }
  if (action === "block" && !a.unblockable) return true;
  if (a.side === "left" && action === "dodgeR") return true;
  if (a.side === "right" && action === "dodgeL") return true;
  if (a.side === "center" && (action === "dodgeL" || action === "dodgeR" || action === "duck")) return true;
  return false;
}

function applyDefense(s: CombatState, save: SaveData, action: Action): void {
  const window = perfectWindow(save);
  const remain = s.attackT;
  let perfect = remain <= window + 0.08 && remain >= 0;
  if (save.equipped.boots === "shadow-boots" && s.firstDodgeRound && (action === "dodgeL" || action === "dodgeR")) {
    perfect = true;
    s.firstDodgeRound = false;
  }
  s.defended = true;
  s.perfect = perfect;
  cancelScrapSwing(s);
  s.scrapPose = action === "duck" ? "duck" : action === "block" || action === "blockLow" ? (action === "blockLow" ? "blockLow" : "block") : action === "dodgeL" ? "dodgeL" : "dodgeR";
  s.scrapPoseT = 0;
  s.holdDefense = true;
  s.rivalOutcome = action === "block" || action === "blockLow" ? "block" : "dodge";
  if (action === "block" || action === "blockLow") {
    let chip = (s.attack?.damage ?? 6) * 0.28 * chipMul(save);
    if (save.equipped.attire === "harbor" && (s.attack?.damage ?? 0) >= 15) chip *= 0.85;
    s.scrapHp = Math.max(1, s.scrapHp - chip);
    drainScrapCardio(s, blockHitCost(save, s.attack?.damage ?? 6, s.rival.id));
    fillKo(s, save, false);
    addFloater(s, "BLOCK!", "#9ad8ff", 0.32, 0.5);
  } else {
    drainScrapCardio(s, DODGE_COST);
    fillKo(s, save, perfect);
    addFloater(s, perfect ? "PERFECT!" : "DODGE!", perfect ? "#ffe14a" : "#9ad8ff", 0.32, 0.5);
    if (perfect) {
      s.stats.perfects++;
      s.comboT = Math.max(s.comboT, COMBO_WINDOW * 0.7);
    }
  }
  if (s.rival.bout === 1) s.tutorial = "COUNTER NOW!";
}

export function handleAction(s: CombatState, save: SaveData, action: Action): ActionResult {
  if (s.phase !== "fight") return "ignored";
  s.lastPlayerMove = action;
  if (action === "block" || action === "blockLow") return "ok";
  if (s.scrapPose === "knockdown") return "ignored";

  if (s.attack && (s.rivalPose === "tell" || (s.rivalPose === "attack" && !s.rivalResolved))) {
    if (s.attack.feint) {
      if (action === "dodgeL" || action === "dodgeR" || action === "duck") {
        addFloater(s, "FEINT!", "#c8c8c8", 0.5, 0.3);
        cancelScrapSwing(s);
        s.scrapPose = action === "duck" ? "duck" : action === "dodgeL" ? "dodgeL" : "dodgeR";
        s.scrapPoseT = 0;
        drainScrapCardio(s, DODGE_COST);
      }
      return "ok";
    }
    if (defendOk(s, save, action) && !s.defended) {
      applyDefense(s, save, action);
      return "ok";
    }
  }

  if (action === "dodgeL" || action === "dodgeR" || action === "duck") {
    cancelScrapSwing(s);
    s.scrapPose = action === "duck" ? "duck" : action === "dodgeL" ? "dodgeL" : "dodgeR";
    s.scrapPoseT = 0;
    drainScrapCardio(s, DODGE_COST);
    return "ok";
  }

  if (s.scrapPose === "hit") return "ignored";
  if (scrapSwingBusy(s)) return "ignored";

  if (action === "super" || action === "jabL" || action === "jabR" || action === "body") {
    if (s.scrapGassed) {
      s.gassedDenyT = 0.45;
      addFloater(s, "GASSED!", "#ff8a1f", 0.3, 0.5);
      return "gassed";
    }
  }

  if (action === "super") {
    if (s.ko < 100) return "ignored";
    s.ko = 0;
    s.stats.usedSuper = true;
    s.scrapPose = "super";
    s.scrapPoseT = 0;
    s.scrapSwing = { kind: "super", resolved: false, connected: false, blocked: false };
    s.scrapPunchStreak += 1;
    s.scrapPunchIdleT = 0;
    drainScrapCardio(s, SUPER_COST);
    maybeRivalGuard(s);
    return "ok";
  }

  if (action === "jabL" || action === "jabR" || action === "body") {
    drainScrapCardio(s, action === "body" ? BODY_COST : JAB_COST);
    s.scrapPose = action === "body" ? "body" : action === "jabL" ? "punchL" : "punchR";
    s.scrapPoseT = 0;
    s.scrapSwing = {
      kind: action === "body" ? "body" : action === "jabL" ? "jabL" : "jabR",
      resolved: false,
      connected: false,
      blocked: false,
    };
    s.scrapPunchStreak += 1;
    s.scrapPunchIdleT = 0;
    maybeRivalGuard(s);
    return "ok";
  }
  return "ok";
}

function resolveScrapSwing(s: CombatState, save: SaveData): void {
  const swing = s.scrapSwing;
  if (!swing || swing.resolved) return;
  swing.resolved = true;
  const action = swing.kind;

  if (action === "super") {
    const good = s.superWindow > 0 || s.rival.bout === 1 || s.rivalPose === "stun";
    if (good) {
      swing.connected = true;
      addFloater(s, "KO!", "#ff8a1f", 0.55, 0.28);
      resetCombo(s);
      s.ko = 0;
      hurtRival(s, save, 48 * superMul(save) * powerMul(save), true);
    } else {
      addFloater(s, "WHIFF!", "#ff8a1f");
      s.superWindow = 0;
    }
    return;
  }

  const countering = s.counterT > 0 || s.rivalPose === "stun";
  if ((s.rival.id === "shen" || s.rival.id === "otto" || s.rival.id === "frost") && s.rivalPose === "tell" && s.attack?.kind === "counter") {
    hurtScrap(s, save, 14);
    addFloater(s, "COUNTERED!", "#ff6a6a", 0.4, 0.45);
    return;
  }
  if (s.rival.id === "moe" && action !== "body" && s.rivalPose !== "stun") {
    swing.blocked = true;
    addFloater(s, "TRAY!", "#c8d0d8");
    drainScrapCardio(s, TRAY_EXTRA);
    return;
  }
  if (s.rival.id === "grimm" && action !== "body" && s.rivalPose === "guard") {
    swing.blocked = true;
    addFloater(s, "IRON WALL!", "#8a8e96");
    return;
  }
  if (s.rivalPose === "guard" && action !== "body" && !countering) {
    swing.blocked = true;
    addFloater(s, "GUARD!", "#c8d0d8");
    return;
  }
  let dmg = (action === "body" ? 9 : 7) * powerMul(save);
  if (countering) {
    dmg *= 1.55 * counterMul(save);
    if (s.saltsBoost) dmg *= 1.2;
    addFloater(s, s.perfect ? "POW!" : "COUNTER!", s.perfect ? "#ffe14a" : "#ff8a1f");
    s.rivalPose = "stun";
    s.rivalPoseT = 0;
    s.counterT = 0;
    s.superWindow = 0.85 + stunBonus(save);
    if (s.rival.bout === 1 && s.ko >= 100) s.tutorial = "TAP SUPER!";
  } else {
    dmg *= 0.45;
    addFloater(s, "PAT", "#f4f4f4");
    if (!s.rivalGassed && shouldCounter(s.rival, s.scrapGassed)) {
      s.idleT = Math.min(s.idleT, punishIdle(s.rival));
    }
  }
  if (action === "body" && save.equipped.wraps === "coach-tape") dmg *= 1.1;
  if (save.training.power >= 3 && (s.rival.id === "moe" || s.rival.id === "grimm")) dmg *= 1.15;
  if (save.equipped.gloves === "chrome" && countering) dmg *= 1.1;
  swing.connected = true;
  landComboHit(s, save, countering);
  if (action === "body") {
    const guarding = s.rivalPose === "guard" || s.rival.id === "moe" || s.rival.id === "grimm";
    drainRivalCardio(s, bodySapAmount(save, guarding));
    addFloater(s, "BODY!", "#ffb070", 0.58, 0.4);
  }
  hurtRival(s, save, dmg, false);
}

function beginRivalSwing(s: CombatState): void {
  s.rivalPose = "attack";
  s.rivalPoseT = 0;
  s.attackT = RIVAL_SWING;
  s.rivalResolved = false;
  drainRivalCardio(s, rivalAttackCost(s.attack));
  if (s.attack?.kind === "hazard") {
    s.hazardX = Math.random();
    s.hazardT = 0.8;
  }
  if (s.defended) {
    s.rivalOutcome = defenseOutcome(s.scrapPose);
    s.holdDefense = true;
  } else {
    s.rivalOutcome = "pending";
  }
}

function resolveRivalSwing(s: CombatState, save: SaveData, guardHead: boolean, guardBody: boolean): void {
  if (!s.attack || s.rivalResolved) return;
  s.rivalResolved = true;
  if (s.defended) {
    s.rivalOutcome = defenseOutcome(s.scrapPose);
    s.hitstop = 0.05;
    s.shake = s.rivalOutcome === "block" ? 6 : 3;
    return;
  }
  const low = s.attack.height === "low" || s.attack.kind === "sweep" || s.attack.kind === "uppercut";
  const overhead = s.attack.height === "overhead" || !!s.attack.unblockable;
  if (guardBody && (low || overhead) && (!s.attack.unblockable || overhead)) {
    applyDefense(s, save, overhead ? "duck" : "blockLow");
    s.rivalOutcome = overhead ? "dodge" : "block";
    s.hitstop = 0.05;
    s.shake = 6;
  } else if (guardHead && !low && !overhead && !s.attack.unblockable) {
    applyDefense(s, save, "block");
    s.rivalOutcome = "block";
    s.hitstop = 0.05;
    s.shake = 6;
  } else if ((guardHead || guardBody) && !overhead) {
    hurtScrap(s, save, s.attack.damage * 0.55);
    addFloater(s, low ? "TOO HIGH!" : "TOO LOW!", "#ffb070", 0.35, 0.5);
    if (s.rival.bout === 1) s.tutorial = low ? "BLOCK BODY! DOWN" : "BLOCK HEAD! UP";
    s.rivalOutcome = "hit";
  } else {
    hurtScrap(s, save, s.attack.damage);
    addFloater(s, "HIT!", "#ff6a6a", 0.35, 0.5);
    if (s.rival.bout === 1) s.tutorial = "DODGE OR BLOCK!";
    s.rivalOutcome = "hit";
  }
}

export function updateCombat(
  s: CombatState,
  save: SaveData,
  dt: number,
  blocking: boolean,
  blockLow = false,
): void {
  const guardHead = blocking && !blockLow;
  const guardBody = blockLow;
  if (s.hitstop > 0) {
    s.hitstop -= dt;
    if (s.phase === "fight") tickCardio(s, save, dt, guardHead || guardBody);
    return;
  }
  s.shake = Math.max(0, s.shake - dt * 28);
  s.flash = Math.max(0, s.flash - dt);
  s.tellFlash = Math.max(0, s.tellFlash - dt * 1.4);
  s.spiceBlur = Math.max(0, s.spiceBlur - dt);
  s.trashT = Math.max(0, s.trashT - dt);
  s.scrapPoseT += dt;
  s.rivalPoseT += dt;
  s.counterT = Math.max(0, s.counterT - dt);
  s.superWindow = Math.max(0, s.superWindow - dt);
  s.hazardT = Math.max(0, s.hazardT - dt);
  for (const f of s.floaters) f.life -= dt;
  s.floaters = s.floaters.filter((f) => f.life > 0);

  if (s.phase === "fight" && (s.scrapPose === "guard" || s.scrapPose === "idle" || s.scrapPose === "block" || s.scrapPose === "blockLow")) {
    if (guardBody) s.scrapPose = "blockLow";
    else if (guardHead) s.scrapPose = "block";
    else s.scrapPose = "guard";
  }

  if (s.phase === "intro") return;

  if (s.phase === "knockdown") {
    tickCardio(s, save, dt, false);
    const fallT = s.kdWho === "scrap" ? s.scrapPoseT : s.rivalPoseT;
    if (fallT < KD_FALL) return;
    s.shake = Math.max(s.shake, 14);
    s.flash = Math.max(s.flash, 0.05);
    s.phase = "count";
    s.count = 1;
    s.countT = 0;
    s.message = "1";
    return;
  }

  if (s.phase === "count") {
    tickCardio(s, save, dt, false);
    s.countT += dt;
    const scrapKo = s.kdWho === "scrap" && s.scrapKd >= 3;
    const rivalKo = s.kdWho === "rival" && s.rivalKd >= 3;
    if (s.count >= 10 && (scrapKo || rivalKo)) {
      s.message = "KO!";
      if (s.countT >= 0.9) {
        if (scrapKo) endBout(s, "rival", true);
        else endBout(s, "scrap", true);
      }
      return;
    }
    if (s.countT >= 0.55) {
      s.countT = 0;
      s.count++;
      s.message = String(s.count);
      if (s.count >= 8 && s.kdWho === "scrap" && s.scrapKd < 3) {
        getUp(s, save);
      } else if (s.count >= 10) {
        if (rivalKo) {
          s.message = "KO!";
        } else if (scrapKo) {
          s.message = "KO!";
        } else getUp(s, save);
      } else if (s.count >= 7 && s.kdWho === "rival") {
        getUp(s, save);
      }
    }
    return;
  }

  if (s.phase !== "fight") return;

  s.clock -= dt;
  tickCardio(s, save, dt, guardHead || guardBody);
  s.scrapPunchIdleT += dt;
  if (s.scrapPunchIdleT > 0.85) s.scrapPunchStreak = 0;
  if (s.comboT > 0) {
    s.comboT = Math.max(0, s.comboT - dt);
    if (s.comboT <= 0) resetCombo(s);
  }
  if (s.rivalGuardT > 0) {
    s.rivalGuardT = Math.max(0, s.rivalGuardT - dt);
    if (s.rivalGuardT <= 0 && s.rivalPose === "guard" && s.rival.id !== "shen") s.rivalPose = "idle";
  }
  if (s.scrapGassed && !s.attack && !s.rivalGassed) {
    s.idleT = Math.min(s.idleT, punishIdle(s.rival) + 0.18);
  }

  if (s.scrapSwing && !s.scrapSwing.resolved && !scrapPunching(s)) cancelScrapSwing(s);

  const punchKind = scrapPoseKind(s.scrapPose);
  if (punchKind && s.scrapSwing && !s.scrapSwing.resolved && s.scrapPoseT >= scrapImpactAt(punchKind)) {
    resolveScrapSwing(s, save);
    if (s.phase !== "fight") return;
  }
  if (punchKind && s.scrapPoseT > scrapSwingDur(punchKind)) {
    s.scrapPose = guardBody ? "blockLow" : guardHead ? "block" : "guard";
    s.scrapSwing = null;
  } else if (!s.holdDefense && s.scrapPose === "hit" && s.scrapPoseT > HIT_REACT) {
    s.scrapPose = guardBody ? "blockLow" : guardHead ? "block" : "guard";
  } else if (
    !s.holdDefense &&
    s.scrapPoseT > dodgeRecover(save) &&
    (s.scrapPose === "dodgeL" || s.scrapPose === "dodgeR" || s.scrapPose === "duck")
  ) {
    s.scrapPose = guardBody ? "blockLow" : guardHead ? "block" : "guard";
  }
  if (s.rivalPoseT > HIT_REACT && s.rivalPose === "hit") {
    s.rivalPose = "stun";
  }
  const stunTime = 0.55 + stunBonus(save);
  if (s.rivalPose === "stun" && s.rivalPoseT > stunTime) resumeRivalAfterStun(s);
  const dazedTime = save.equipped.wraps === "mesh" ? 0.78 : 0.92;
  if (s.scrapPose === "dazed" && s.scrapPoseT > dazedTime) s.scrapPose = "guard";
  if (s.rivalPose === "dazed" && s.rivalPoseT > 0.92) s.rivalPose = "idle";

  if (s.clock <= 0) {
    endRound(s);
    return;
  }

  if (s.attack && (s.rivalPose === "idle" || s.rivalPose === "guard")) {
    resumeRivalAfterStun(s);
  }

  if (s.rival.id === "shen" && !s.attack && (s.rivalPose === "idle" || s.rivalPose === "guard")) {
    s.rivalPose = "guard";
  }

  if (!s.attack) {
    if (s.rivalPose === "dazed") return;
    if (s.rivalGassed) {
      s.rivalPose = "idle";
      s.idleT = rivalPace(s.rival).openIdle;
      return;
    }
    s.idleT -= dt;
    if (s.rival.id === "shen") {
      const baited = s.lastPlayerMove === "jabL" || s.lastPlayerMove === "jabR" || s.lastPlayerMove === "body" || s.lastPlayerMove === "super";
      const impatient = s.idleT <= -1.15 || s.scrapGassed;
      if (baited || impatient) {
        startTell(s, save);
        s.lastPlayerMove = null;
      }
    } else if (s.idleT <= 0) {
      startTell(s, save);
    }
    return;
  }

  if (s.rivalGassed && s.rivalPose === "tell") {
    s.attack = null;
    s.rivalPose = "idle";
    s.tellFlash = 0;
    s.idleT = rivalPace(s.rival).openIdle;
    return;
  }

  s.attackT -= dt;
  if ((s.rivalPose === "hit" || s.rivalPose === "stun") && s.attackT <= 0 && !s.rivalResolved) {
    s.attackT = 0;
  }
  if (s.rivalPose === "tell" && s.attackT <= 0) {
    if (s.attack.feint) {
      addFloater(s, "FAKE!", "#c8c8c8", 0.55, 0.3);
      s.attack = null;
      s.rivalPose = "idle";
      s.idleT = rivalPace(s.rival).feintGap;
      s.tellFlash = 0;
      return;
    }
    beginRivalSwing(s);
    return;
  }

  if (s.rivalPose === "attack" && !s.rivalResolved && s.rivalPoseT >= RIVAL_IMPACT) {
    resolveRivalSwing(s, save, guardHead, guardBody);
    if (s.phase !== "fight") return;
  }

  if (s.rivalPose === "attack" && s.attackT <= 0) {
    if (s.rivalGassed) {
      s.attack = null;
      s.rivalPose = "idle";
      s.rivalPoseT = 0;
      s.idleT = rivalPace(s.rival).openIdle;
      s.tellFlash = 0;
      s.rivalOutcome = null;
      s.rivalResolved = false;
      s.holdDefense = false;
      return;
    }
    if (s.hitsLeft > 1 && !s.defended) {
      s.hitsLeft--;
      s.hitIndex++;
      s.rivalPose = "tell";
      s.rivalPoseT = 0;
      s.attackT = tellDuration(s, save) * (s.rival.circuit >= 3 ? 0.62 : 0.7);
      s.tellFlash = 1;
      s.defended = false;
      s.rivalResolved = false;
      s.rivalOutcome = null;
      s.holdDefense = false;
      return;
    }
    if (s.hitsLeft > 1 && s.defended) {
      s.hitsLeft--;
      s.hitIndex++;
      s.defended = false;
      s.rivalPose = "tell";
      s.rivalPoseT = 0;
      s.attackT = tellDuration(s, save) * (s.rival.circuit >= 3 ? 0.68 : 0.76);
      s.tellFlash = 1;
      s.rivalResolved = false;
      s.rivalOutcome = null;
      s.holdDefense = false;
      return;
    }
    if (s.defended) {
      s.counterT = Math.max(s.counterT, 0.7 + stunBonus(save));
      s.superWindow = Math.max(s.superWindow, 0.9);
    }
    const defended = s.defended;
    s.attack = null;
    s.rivalPose = defended ? "stun" : "idle";
    s.rivalPoseT = 0;
    s.idleT = restGap(s.rival, defended);
    s.tellFlash = 0;
    s.rivalOutcome = null;
    s.rivalResolved = false;
    s.holdDefense = false;
    if (s.scrapPose === "dodgeL" || s.scrapPose === "dodgeR" || s.scrapPose === "duck") {
      s.scrapPose = guardBody ? "blockLow" : guardHead ? "block" : "guard";
    }
    if (!defended && !s.rivalGassed && shouldCombo(s.rival, s.rivalStamina, s.rivalStaminaMax)) {
      startTell(s, save);
      s.tellDur *= comboTellScale(s.rival);
      s.attackT = s.tellDur;
    }
  }
}

export function payout(s: CombatState, save: SaveData, firstClear: boolean): number {
  const base = firstClear ? Math.round(100 + ((s.rival.bout - 1) * 600) / 19) + (s.rival.bout === 5 ? 120 : s.rival.bout === 10 ? 200 : s.rival.bout === 15 ? 300 : s.rival.bout === 20 ? 500 : 0) : 0;
  let purse = s.stats.won ? (firstClear ? base : Math.round(baseOrFirst(s.rival.bout) * 0.3)) : Math.round(baseOrFirst(s.rival.bout) * 0.2);
  if (s.stats.won) {
    let bonus = 0;
    if (s.stats.cleanKo) bonus += 0.15;
    if (s.stats.round1Ko) bonus += 0.2;
    bonus += Math.min(0.3, s.stats.noHitRounds * 0.1);
    bonus = Math.min(0.55, bonus);
    purse = Math.round(purse * (1 + bonus));
    if (save.equipped.attire === "velvet") purse = Math.round(purse * 1.15);
  }
  if (s.practice && s.stats.won) purse = Math.max(purse, Math.round(baseOrFirst(s.rival.bout) * 0.3));
  return purse;
}

function baseOrFirst(bout: number): number {
  return Math.round(100 + ((bout - 1) * 600) / 19) + (bout === 5 ? 120 : bout === 10 ? 200 : bout === 15 ? 300 : bout === 20 ? 500 : 0);
}
