import { RIVALS } from "./data/roster";

export type ScrapFightSprite = "scrap_guard" | "scrap_jab_l" | "scrap_jab_r" | "scrap_uppercut";
export type ScrapKdSprite = "scrap_kd_fall" | "scrap_kd_flat" | "scrap_kd_pushup" | "scrap_kd_rising";
export type ScrapSprite = ScrapFightSprite | ScrapKdSprite;

export const SCRAP_KD_SPRITES: ScrapKdSprite[] = [
  "scrap_kd_fall",
  "scrap_kd_flat",
  "scrap_kd_pushup",
  "scrap_kd_rising",
];

const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function arenaSrc(circuit: 1 | 2 | 3 | 4): string {
  return `./art/gameplay/arenas/circuit_${circuit}.jpg`;
}

export function fighterSrc(id: string): string {
  return `./art/gameplay/fighters/${id}.png`;
}

export function portraitSrc(id: string): string {
  return `./art/gameplay/portraits/${id}.png`;
}

export function scrapSrc(pose: ScrapSprite): string {
  return `./art/gameplay/scrap/${pose}.png`;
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
    scrapSrc("scrap_guard"),
    scrapSrc("scrap_jab_l"),
    scrapSrc("scrap_jab_r"),
    scrapSrc("scrap_uppercut"),
    ...SCRAP_KD_SPRITES.map((pose) => scrapSrc(pose)),
    fighterSrc(rivalId),
    portraitSrc("scrap"),
    portraitSrc(rivalId),
  ];
}

export function allGameplayArtUrls(): string[] {
  const urls = [
    scrapSrc("scrap_guard"),
    scrapSrc("scrap_jab_l"),
    scrapSrc("scrap_jab_r"),
    scrapSrc("scrap_uppercut"),
    ...SCRAP_KD_SPRITES.map((pose) => scrapSrc(pose)),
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

export function preloadBout(circuit: 1 | 2 | 3 | 4, rivalId: string): Promise<void> {
  return preloadUrls(boutArtUrls(circuit, rivalId));
}

export function preloadAllGameplayArt(): Promise<void> {
  return preloadUrls(allGameplayArtUrls());
}

export function boutArtReady(circuit: 1 | 2 | 3 | 4, rivalId: string): boolean {
  return boutArtUrls(circuit, rivalId).every((src) => getArt(src) !== null);
}
