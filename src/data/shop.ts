import type { GearItem, GearLook, SaveData, Supplement, TrainKey } from "../types";

export const TRAIN_COST = [150, 300, 500, 750, 1050];

export const TRAIN_STATIONS: { key: TrainKey; name: string; blurb: string }[] = [
  { key: "power", name: "Heavy Bag", blurb: "Punch Power · up to +40% damage, guard break sooner at Tier 3+" },
  { key: "footwork", name: "Speed Bag & Jump Rope", blurb: "Footwork · wider perfect-dodge window and faster recovery" },
  { key: "stamina", name: "Sparring Guard", blurb: "Cardio & Block · bigger cardio tank, less chip, faster recovery" },
  { key: "mitt", name: "Mitt Work", blurb: "Counter Edge · up to +50% counter damage and longer stun" },
  { key: "ko", name: "KO Conditioning", blurb: "KO Surge · faster meter fill and harder Super uppercut" },
];

export const SUPPLEMENTS: Supplement[] = [
  { id: "electro", name: "Electrolyte Blitz", cost: 60, corner: false, blurb: "+30% faster cardio regen for the bout." },
  { id: "chin", name: "Iron Chin Chew", cost: 80, corner: false, blurb: "First 3 hits taken deal 40% less damage." },
  { id: "focus", name: "Focus Drops", cost: 90, corner: false, blurb: "Tells glow brighter and linger +0.12s." },
  { id: "adrenaline", name: "Adrenaline Shot", cost: 110, corner: false, blurb: "Start Round 1 and after knockdowns with 35% KO meter." },
  { id: "tonic", name: "Recovery Tonic", cost: 100, corner: true, blurb: "Corner: restore +35% health and refill cardio." },
  { id: "salts", name: "Smelling Salts", cost: 120, corner: true, blurb: "Corner: refill cardio and +20% next-round counter damage." },
];

export const GEAR: GearItem[] = [
  { id: "gym-tape", slot: "gloves", name: "Gym Tape Wraps", unlockBout: 0, cost: 0, perk: "Teal starter gloves. Balanced baseline.", gloves: "#1aa8a0", gloveShade: "#0e6e6a" },
  { id: "chrome", slot: "gloves", name: "Chrome Knuckles", unlockBout: 5, cost: 250, perk: "Counters break enemy guard 1 hit sooner.", gloves: "#c8d0d8", gloveShade: "#8a949e" },
  { id: "golds", slot: "gloves", name: "Flashlight Golds", unlockBout: 10, cost: 450, perk: "Rival feints show a faint gray flicker.", gloves: "#f0c84a", gloveShade: "#c49a20" },
  { id: "brass", slot: "gloves", name: "Clockwork Brass", unlockBout: 15, cost: 650, perk: "Perfect counters in combos fill KO +15% faster.", gloves: "#c9a227", gloveShade: "#8a6e12" },
  { id: "titan", slot: "gloves", name: "Titan Iron Gloves", unlockBout: 19, cost: 900, perk: "First hit taken each round deals half damage.", gloves: "#4a3030", gloveShade: "#8b1e1e" },
  { id: "champ-teal", slot: "gloves", name: "Champion's Teal Wraps", unlockBout: 20, cost: 0, perk: "Championship trophy cosmetics with golden trim.", gloves: "#1aa8a0", gloveShade: "#f0c84a" },
  { id: "sneakers", slot: "boots", name: "Canvas Sneakers", unlockBout: 0, cost: 0, perk: "Standard ring grip.", boots: "#2a6a68" },
  { id: "hightops", slot: "boots", name: "Grip-Tread High-Tops", unlockBout: 3, cost: 180, perk: "+10% faster side-to-side dodge snap.", boots: "#1a3a38" },
  { id: "neon-laces", slot: "boots", name: "Neon Pulse Laces", unlockBout: 13, cost: 420, perk: "Perfect dodges grant a small bonus chunk of KO meter.", boots: "#ff4fd8" },
  { id: "shadow-boots", slot: "boots", name: "Shadow-Step Boots", unlockBout: 18, cost: 700, perk: "First dodge of every round counts as a Perfect Dodge.", boots: "#3a3050" },
  { id: "teal-kit", slot: "attire", name: "Teal Underdog Kit", unlockBout: 0, cost: 0, perk: "Classic Scrap bandana & teal trunks.", trunks: "#1a6a68", bandana: "#1ec8c0", tank: "#1a6a68" },
  { id: "harbor", slot: "attire", name: "Harbor Denim Trunks", unlockBout: 6, cost: 220, perk: "Blocking heavy hits costs 15% less cardio.", trunks: "#2e4a78", bandana: "#1ec8c0", tank: "#1a6a68" },
  { id: "velvet", slot: "attire", name: "Velvet Showstopper Robe", unlockBout: 10, cost: 380, perk: "+15% bonus Ring Cash on every bout win.", trunks: "#6b2d8b", bandana: "#f0c84a", tank: "#4a1a68" },
  { id: "iron-band", slot: "attire", name: "Iron-Weave Bandana", unlockBout: 16, cost: 620, perk: "Once per bout, survive a KO blow at 1 HP with KO meter.", trunks: "#3a3030", bandana: "#8a8e96", tank: "#2a2a2e" },
  { id: "cotton", slot: "wraps", name: "Basic Cotton Wraps", unlockBout: 0, cost: 0, perk: "Baseline hand protection.", wraps: "#e8e0d0" },
  { id: "mesh", slot: "wraps", name: "Steel-Mesh Mouthguard", unlockBout: 4, cost: 200, perk: "Dazed/stun recovery 25% faster.", wraps: "#8a949e" },
  { id: "coach-tape", slot: "wraps", name: "Coach's Tape", unlockBout: 9, cost: 340, perk: "Body blows drain rival cardio harder, +20% vs a guarding rival.", wraps: "#f0c84a" },
  { id: "gold-guard", slot: "wraps", name: "Championship Gold Guard", unlockBout: 17, cost: 650, perk: "Start every round with a bonus chunk of cardio.", wraps: "#f0c84a" },
];

export const STARTER_OWNED = ["gym-tape", "sneakers", "teal-kit", "cotton"];

export function gearById(id: string): GearItem {
  const g = GEAR.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown gear ${id}`);
  return g;
}

export function scrapLook(save: SaveData): GearLook {
  const gloves = gearById(save.equipped.gloves);
  const boots = gearById(save.equipped.boots);
  const attire = gearById(save.equipped.attire);
  const wraps = gearById(save.equipped.wraps);
  return {
    gloves: gloves.gloves ?? "#1aa8a0",
    gloveShade: gloves.gloveShade ?? "#0e6e6a",
    boots: boots.boots ?? "#2a6a68",
    trunks: attire.trunks ?? "#1a6a68",
    bandana: attire.bandana ?? "#1ec8c0",
    wraps: wraps.wraps ?? "#e8e0d0",
    tank: attire.tank ?? "#1a6a68",
    tankShade: "#0e4a48",
  };
}

export function unlockedGear(save: SaveData, item: GearItem): boolean {
  if (item.unlockBout === 0) return true;
  return save.cleared[item.unlockBout - 1] === true;
}
