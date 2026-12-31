export type Screen =
  | "title"
  | "circuits"
  | "vs"
  | "fight"
  | "corner"
  | "shop"
  | "result"
  | "codex"
  | "controls"
  | "settings";

export type Side = "left" | "right" | "center";
export type Height = "high" | "low" | "overhead";
export type AttackKind =
  | "jab"
  | "hook"
  | "haymaker"
  | "uppercut"
  | "sweep"
  | "slam"
  | "dash"
  | "flurry"
  | "feint"
  | "charge"
  | "shout"
  | "dive"
  | "counter"
  | "hazard";

export type Pose =
  | "idle"
  | "tell"
  | "attack"
  | "guard"
  | "hit"
  | "stun"
  | "knockdown"
  | "victory"
  | "dodgeL"
  | "dodgeR"
  | "duck"
  | "block"
  | "blockLow"
  | "punchL"
  | "punchR"
  | "body"
  | "super"
  | "dazed";

export type BodyKind =
  | "lanky"
  | "skinny"
  | "chubby"
  | "bouncy"
  | "huge"
  | "burly"
  | "slim"
  | "athletic"
  | "chef"
  | "monk"
  | "volcanic"
  | "mirror"
  | "enforcer"
  | "titan"
  | "showboat"
  | "gentleman";

export type GearSlot = "gloves" | "boots" | "attire" | "wraps";
export type TrainKey = "power" | "footwork" | "stamina" | "mitt" | "ko";

export interface AttackDef {
  id: string;
  name: string;
  kind: AttackKind;
  side: Side;
  height: Height;
  unblockable?: boolean;
  feint?: boolean;
  damage: number;
  hits?: number;
  tellScale?: number;
}

export interface RivalLook {
  body: BodyKind;
  skin: string;
  skinShade: string;
  hair: string;
  outfit: string;
  outfitShade: string;
  trunks: string;
  gloves: string;
  gloveShade: string;
  boots: string;
  accent: string;
  extras: string[];
}

export interface Rival {
  bout: number;
  id: string;
  name: string;
  short: string;
  title: string;
  circuit: 1 | 2 | 3 | 4;
  tellMs: number;
  tellColor: string;
  tellCue: string;
  trash: string[];
  attacks: AttackDef[];
  gimmick: string;
  superMoment: string;
  hp: number;
  power: number;
  titleBoss: boolean;
  superOnlyKd: boolean;
  portrait?: string;
  look: RivalLook;
}

export interface Circuit {
  id: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  bouts: string;
  poster: string;
  accent: string;
}

export interface Supplement {
  id: string;
  name: string;
  cost: number;
  corner: boolean;
  blurb: string;
}

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  unlockBout: number;
  cost: number;
  perk: string;
  gloves?: string;
  gloveShade?: string;
  boots?: string;
  trunks?: string;
  bandana?: string;
  wraps?: string;
  tank?: string;
}

export interface Equipped {
  gloves: string;
  boots: string;
  attire: string;
  wraps: string;
}

export interface Training {
  power: number;
  footwork: number;
  stamina: number;
  mitt: number;
  ko: number;
}

export interface SaveData {
  cash: number;
  unlockedBout: number;
  cleared: boolean[];
  training: Training;
  owned: string[];
  equipped: Equipped;
  muteSfx: boolean;
  muteMusic: boolean;
  practice: boolean;
  seenTutorial: boolean;
}

export interface FightStats {
  hitsTaken: number;
  knockdownsDealt: number;
  knockdownsTaken: number;
  perfects: number;
  usedSuper: boolean;
  noHitRounds: number;
  round: number;
  won: boolean;
  tko: boolean;
  round1Ko: boolean;
  cleanKo: boolean;
}

export interface GearLook {
  gloves: string;
  gloveShade: string;
  boots: string;
  trunks: string;
  bandana: string;
  wraps: string;
  tank: string;
  tankShade: string;
}
