import { RIVALS } from "./data/roster";
import { rivalClipIds } from "./data/rivalClips";

export type ScrapStandSprite =
  | "scrap_guard"
  | "scrap_dodge_l"
  | "scrap_dodge_r"
  | "scrap_duck"
  | "scrap_block"
  | "scrap_block_low"
  | "scrap_hit"
  | "scrap_dazed"
  | "scrap_victory";

export type ScrapPunchSprite =
  | "scrap_jab_l_1"
  | "scrap_jab_l_2"
  | "scrap_jab_l_3"
  | "scrap_jab_l_4"
  | "scrap_jab_l_5"
  | "scrap_jab_l_6"
  | "scrap_jab_l_7"
  | "scrap_jab_r_1"
  | "scrap_jab_r_2"
  | "scrap_jab_r_3"
  | "scrap_jab_r_4"
  | "scrap_jab_r_5"
  | "scrap_jab_r_6"
  | "scrap_jab_r_7"
  | "scrap_body_1"
  | "scrap_body_2"
  | "scrap_body_3"
  | "scrap_body_4"
  | "scrap_body_5"
  | "scrap_body_6"
  | "scrap_body_7"
  | "scrap_super_1"
  | "scrap_super_2"
  | "scrap_super_3"
  | "scrap_super_4"
  | "scrap_super_5"
  | "scrap_super_6"
  | "scrap_super_7";

export type ScrapFightSprite = ScrapStandSprite | ScrapPunchSprite;
export type ScrapKdSprite =
  | "scrap_kd_fall_1"
  | "scrap_kd_fall_2"
  | "scrap_kd_fall_3"
  | "scrap_kd_flat"
  | "scrap_kd_pushup"
  | "scrap_kd_knee"
  | "scrap_kd_rising";
export type ScrapSprite = ScrapFightSprite | ScrapKdSprite;

export const SCRAP_STAND_SPRITES: ScrapStandSprite[] = [
  "scrap_guard",
  "scrap_dodge_l",
  "scrap_dodge_r",
  "scrap_duck",
  "scrap_block",
  "scrap_block_low",
  "scrap_hit",
  "scrap_dazed",
  "scrap_victory",
];

export const SCRAP_PUNCH_SPRITES: ScrapPunchSprite[] = [
  "scrap_jab_l_1",
  "scrap_jab_l_2",
  "scrap_jab_l_3",
  "scrap_jab_l_4",
  "scrap_jab_l_5",
  "scrap_jab_l_6",
  "scrap_jab_l_7",
  "scrap_jab_r_1",
  "scrap_jab_r_2",
  "scrap_jab_r_3",
  "scrap_jab_r_4",
  "scrap_jab_r_5",
  "scrap_jab_r_6",
  "scrap_jab_r_7",
  "scrap_body_1",
  "scrap_body_2",
  "scrap_body_3",
  "scrap_body_4",
  "scrap_body_5",
  "scrap_body_6",
  "scrap_body_7",
  "scrap_super_1",
  "scrap_super_2",
  "scrap_super_3",
  "scrap_super_4",
  "scrap_super_5",
  "scrap_super_6",
  "scrap_super_7",
];

export const SCRAP_KD_SPRITES: ScrapKdSprite[] = [
  "scrap_kd_fall_1",
  "scrap_kd_fall_2",
  "scrap_kd_fall_3",
  "scrap_kd_flat",
  "scrap_kd_pushup",
  "scrap_kd_knee",
  "scrap_kd_rising",
];

export const SCRAP_FIGHT_SPRITES: ScrapSprite[] = [
  ...SCRAP_STAND_SPRITES,
  ...SCRAP_PUNCH_SPRITES,
  ...SCRAP_KD_SPRITES,
];

const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function arenaSrc(circuit: 1 | 2 | 3 | 4): string {
  return `./art/gameplay/arenas/circuit_${circuit}.jpg`;
}

export function fighterSrc(id: string): string {
  return `./art/gameplay/fighters/${id}.png`;
}

export function rivalGuardSrc(id: string): string {
  return `./art/gameplay/rivals/${id}/guard.png?v=round1`;
}

export function rivalFrameSrc(id: string, clip: string, frame: 1 | 2 | 3 | 4): string {
  return `./art/gameplay/rivals/${id}/${clip}_${frame}.png?v=round1`;
}

export const RIVAL_KD_FRAMES = ["kd_fall_1", "kd_fall_2", "kd_fall_3", "kd_flat", "kd_pushup", "kd_knee", "kd_rising"] as const;
export type RivalKdFrame = (typeof RIVAL_KD_FRAMES)[number];

export function rivalKdSrc(id: string, frame: RivalKdFrame): string {
  return `./art/gameplay/rivals/${id}/${frame}.png?v=round1`;
}

export function rivalBoutArtUrls(id: string): string[] {
  const urls = [rivalGuardSrc(id)];
  for (const clip of rivalClipIds(id)) {
    urls.push(rivalFrameSrc(id, clip, 1), rivalFrameSrc(id, clip, 2), rivalFrameSrc(id, clip, 3), rivalFrameSrc(id, clip, 4));
  }
  for (const frame of RIVAL_KD_FRAMES) urls.push(rivalKdSrc(id, frame));
  return urls;
}

export function portraitSrc(id: string): string {
  return `./art/gameplay/portraits/${id}.png`;
}

export function scrapSrc(pose: ScrapSprite): string {
  return `./art/gameplay/scrap/${pose}.png?v=round1`;
}

export function getArt(src: string): HTMLImageElement | null {
  const img = cache.get(src);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export function loadArt(src: string): Promise<HTMLImageElement> {
  const ready = getArt(src);
  if (ready) return Promise.resolve(ready);
  const inflight = pending.get(src);
  if (inflight) return inflight;
  const img = cache.get(src) ?? new Image();
  cache.set(src, img);
  const job = new Promise<HTMLImageElement>((resolve, reject) => {
    img.onload = () => {
      pending.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      pending.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    img.src = src;
  });
  pending.set(src, job);
  return job;
}

export function boutArtUrls(circuit: 1 | 2 | 3 | 4, rivalId: string): string[] {
  return [
    arenaSrc(circuit),
    ...SCRAP_FIGHT_SPRITES.map((pose) => scrapSrc(pose)),
    fighterSrc(rivalId),
    ...rivalBoutArtUrls(rivalId),
    portraitSrc("scrap"),
    portraitSrc(rivalId),
  ];
}

export function allGameplayArtUrls(): string[] {
  const urls = [
    ...SCRAP_FIGHT_SPRITES.map((pose) => scrapSrc(pose)),
    portraitSrc("scrap"),
    arenaSrc(1),
    arenaSrc(2),
    arenaSrc(3),
    arenaSrc(4),
  ];
  for (const rival of RIVALS) {
    urls.push(fighterSrc(rival.id), portraitSrc(rival.id));
  }
  return urls;
}

export async function preloadUrls(urls: string[]): Promise<void> {
  await Promise.all(urls.map((src) => loadArt(src)));
}

export function evictOtherRivals(keepRivalId: string): void {
  const keepPrefix = `./art/gameplay/rivals/${keepRivalId}/`;
  for (const key of Array.from(cache.keys())) {
    if (key.startsWith("./art/gameplay/rivals/") && !key.startsWith(keepPrefix)) {
      cache.delete(key);
      pending.delete(key);
    }
  }
}

export function preloadBout(circuit: 1 | 2 | 3 | 4, rivalId: string): Promise<void> {
  evictOtherRivals(rivalId);
  return preloadUrls(boutArtUrls(circuit, rivalId));
}

export function preloadAllGameplayArt(): Promise<void> {
  return preloadUrls(allGameplayArtUrls());
}

export function boutArtReady(circuit: 1 | 2 | 3 | 4, rivalId: string): boolean {
  return boutArtUrls(circuit, rivalId).every((src) => getArt(src) !== null);
}
